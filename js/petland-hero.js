/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.2 — 5개 모험가 클래스 · 초보 장비 세트 · 무기 성장 · 필드 액션(콤보/스킬/회피) */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const THREE = window.THREE; const W = D.W;
/* v116: 전역 Sfx 미정의(ReferenceError가 try/catch에 삼켜져 무음) → window.GameAudio 폴백으로 필드 3연타·레벨업·궁·회피 SFX 복구 */
const Sfx = window.GameAudio || {};

D.HERO_CLASSES = {
  knight:    { cls: 'knight',    ko: '전사',     role: '근접 · 방패 막기',      file: 'assets/heroes/knight.glb',       weapon: '낡은 철검',   atk: 12, spd: 7.4, range: 2.6,  cd: 0.46, hits: 3, color: '#c9d6e8', skill: '방패 강타', skillDesc: '전방으로 방패 돌진 강타! 넉백 + 기절', desc: '3연속 참격! 방패로 받는 피해 -25%. 어떤 상황도 안정적인 올라운더.', atkClip: '1H_Melee_Attack_Slice_Horizontal', atkClip2: '1H_Melee_Attack_Slice_Diagonal', atkClip3: '1H_Melee_Attack_Chop', atkClip4: '1H_Melee_Attack_Stab', skillClip: '1H_Melee_Attack_Chop', icon: 'sword' },
  barbarian: { cls: 'barbarian', ko: '버서커',   role: '광역 회전 · 강한 넉백',  file: 'assets/heroes/barbarian.glb',    weapon: '견습생 도끼',   atk: 22, spd: 6.9, range: 3.2,  cd: 0.95, hits: 1, color: '#ff9a7a', skill: '회전 베기', skillDesc: '주변 360° 광역 회전 참격 + 거대한 밀치기', desc: '느리지만 넓고 묵직한 회전 베기! 큰 피해와 강한 밀치기.', atkClip: '2H_Melee_Attack_Spin', atkClip2: '2H_Melee_Attack_Slice', atkClip3: '2H_Melee_Attack_Chop', skillClip: '2H_Melee_Attack_Spin', icon: 'axe' },
  mage:      { cls: 'mage',      ko: '마법사',   role: '원거리 마법 · 범위 폭발', file: 'assets/heroes/mage.glb',         weapon: '낡은 마법봉',   atk: 9,  spd: 7.0, range: 9.5,  cd: 0.80, hits: 1, color: '#b08cff', skill: '유성 낙하', skillDesc: '전방에 유성 3연 폭발 — 넓은 범위 마법 피해', desc: '원거리 마법탄을 발사해 폭발 범위 피해! 안전한 거리에서 싸워요.', atkClip: 'Spellcast_Shoot', atkClip2: 'Spellcast_Raise', atkClip3: 'Spellcasting', skillClip: 'Throw', icon: 'staff' },
  rogue:     { cls: 'rogue',     ko: '로그',     role: '초고속 연격 · 대시 강타', file: 'assets/heroes/rogue_hooded.glb', weapon: '낡은 쌍단검', atk: 5,  spd: 8.3, range: 2.1,  cd: 0.24, hits: 1, color: '#8ce690', skill: '그림자 돌진', skillDesc: '그림자 속으로 순간 돌진 — 지나간 자리를 연격!', desc: '엄청나게 빠른 연격! 4타마다 적에게 대시해 강타를 날려요.', atkClip: '1H_Melee_Attack_Stab', atkClip2: '1H_Melee_Attack_Slice_Diagonal', atkClip3: '1H_Melee_Attack_Chop', skillClip: '1H_Melee_Attack_Spin', icon: 'dagger' },
  ranger:    { cls: 'ranger',    ko: '궁수',   role: '원거리 · 석궁 사격', file: 'assets/heroes/rogue.glb',        weapon: '낡은 목제 석궁',     atk: 7,  spd: 7.9, range: 10.5, cd: 0.42, hits: 1, color: '#7fe0c0', skill: '연속 화살', skillDesc: '전방 부채꼴 5연 화살 폭풍!', desc: '빠른 화살을 연사! 공격 후 뒤로 살짝 물러나며 회피해요.', atkClip: 'CPL_CrossbowShot', atkClip2: 'CPL_CrossbowShot', icon: 'bow', tint: 0x5fd6a0 }
};
D.HERO_ORDER = ['knight', 'barbarian', 'mage', 'rogue', 'ranger'];
D.HERO_TINTS = [
  { ko: '기본',   hex: null },
  { ko: '장밋빛', hex: 0xff7a9c },
  { ko: '하늘빛', hex: 0x5fc8ff },
  { ko: '숲빛',   hex: 0x7fe08a },
  { ko: '골드빛', hex: 0xffd45e },
  { ko: '은빛', hex: 0xb8c0ca },
  { ko: '눈꽃빛', hex: 0xf4f4ef },
  { ko: '밤하늘', hex: 0x343949 },
  { ko: '코코아', hex: 0x8a6950 },
  { ko: '홍염', hex: 0xca4545 },
  { ko: '귤빛', hex: 0xed9145 },
  { ko: '비취빛', hex: 0x226c4c },
  { ko: '청록빛', hex: 0x43b8ac },
  { ko: '사파이어', hex: 0x426dc4 },
  { ko: '라벤더', hex: 0xa18add },
  { ko: '자수정', hex: 0x8146b1 },
  { ko: '모래빛', hex: 0xd4b991 }
];

/* v65(#52151): 장착 무기 종류별 공격 모션 매칭 — 맨손=주먹, 검/단검=베기 콤보, 망치·대검=양손 강타, 지팡이·홀=시전, 활=사격 */
const WEAPON_MOTIONS = {
  fist:   { atk: ['1H_Melee_Attack_Stab', '1H_Melee_Attack_Chop', '1H_Melee_Attack_Stab', '1H_Melee_Attack_Chop'], skill: '1H_Melee_Attack_Chop' },
  sword:  { atk: ['1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Chop', '1H_Melee_Attack_Stab'], skill: '1H_Melee_Attack_Chop' },
  dagger: { atk: ['1H_Melee_Attack_Stab', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Chop'], skill: '1H_Melee_Attack_Chop' },
  heavy:  { atk: ['2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice', '2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice'], skill: '2H_Melee_Attack_Chop' },
  staff:  { atk: ['Spellcast_Shoot', 'Spellcast_Raise', 'Spellcasting', 'Spellcast_Shoot'], skill: 'Spellcast_Raise' },
  bow:    { atk: ['CPL_CrossbowShot'], skill: 'CPL_CrossbowShot' }
};
function weaponMotionKey(cls, gear){
  if (gear && gear.weaponOn === false) return 'fist';
  switch (cls) {
    case 'paladin': case 'blackknight': case 'barbarian': return 'heavy';
    case 'witch': case 'druid': case 'cleric': case 'mage': return 'staff';
    case 'ranger': return 'bow';
    case 'rogue': case 'ninja': case 'vampire': return 'dagger';
    default: return 'sword';
  }
}
const V96_NEW_CLASSES = { paladin: 1, ninja: 1, witch: 1, blackknight: 1, vampire: 1, druid: 1, cleric: 1 };

/* 장비 성장: 시작 장비는 소박, 강화하면 ATK·공격속도·무기 광채 상승 */
W.heroGear = function(){
  const h = D.game.hero || (D.game.hero = { cls: 'knight', gearLv: 1 });
  if (!D.HERO_CLASSES[h.cls]) h.cls = 'knight';
  const c = D.HERO_CLASSES[h.cls]; const g = Math.max(1, h.gearLv || 1);
  /* v69(#50299): 무기 해제(맨손) — 모든 클래스가 근접 주먹 사거리로 전환 */
  const bareHand = !!(h.equip && Object.prototype.hasOwnProperty.call(h.equip, 'weapon') && h.equip.weapon === null);
  const reach = bareHand ? Math.min(c.range, 2.2) : c.range;
  const atk = Math.round(c.atk + (g - 1) * Math.max(1.5, c.atk * 0.24));
  const cd = +(c.cd * (1 - Math.min(0.3, (g - 1) * 0.035))).toFixed(3);
  const weapon = (g <= 1 ? c.weapon : g <= 3 ? c.weapon.replace(/^.*?(석궁|검|도끼|봉|단검|활)$/, '강화 $1') : '전설의 ' + c.weapon.replace(/^.*?(석궁|검|도끼|봉|단검|활)$/, '$1'));
  const tint = D.HERO_TINTS[(h.tint | 0) % D.HERO_TINTS.length] || D.HERO_TINTS[0];
  return { cls: h.cls, ko: c.ko, role: c.role, weapon, gearLv: g, atk, spd: c.spd, range: reach, bareHand, cd, hits: c.hits, desc: c.desc, skill: c.skill, skillDesc: c.skillDesc, color: c.color, icon: c.icon, glow: Math.min(1, (g - 1) * 0.28), tint: tint.hex, tintIdx: (h.tint | 0) % D.HERO_TINTS.length, lvl: Math.max(1, h.lvl || 1), xp: Math.max(0, h.xp || 0) };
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

/* P1-04: a small, verified-native rig roster. Existing IDs and legacy content stay intact. */
D.STARTER_CLASSES = Object.freeze(['knight','ranger','mage']);
D.STARTER_PORTRAITS = Object.freeze({knight:'assets/brand/starter-knight.webp',ranger:'assets/brand/starter-ranger.webp',mage:'assets/brand/starter-mage.webp'});
D.STARTER_RIGS = Object.freeze({
  knight:{weapon:'1H_Sword',offhand:'Round_Shield',attack:'1H_Melee_Attack_Slice_Horizontal',kind:'melee',release:.40},
  ranger:{weapon:'1H_Crossbow',attack:'CPL_CrossbowShot',kind:'bolt',release:.52},
  mage:{weapon:'1H_Wand',attack:'CPL_WandCast',kind:'magic',release:.55}
});
D.RESERVED_ACTORS = Object.freeze({
  barbarian:'산적 대장',rogue:'도적 정찰병',paladin:'타락한 수호기사',ninja:'그림자 추적자',
  witch:'숲의 마녀',blackknight:'흑기사 군주',vampire:'혈월 귀족',druid:'숲의 관리인',cleric:'성역의 사제'
});
// Atlas cells are specific to the three existing KayKit textures (8 columns x 4 rows).
// STARTER_CLOTH_CELLS = 색상 틴트(염색)로 바뀌는 옷 셀.
// STARTER_ARMOR_OFF_CELLS = v58: 갑옷 해제(armorOn=false) 때 가벼운 린넨 튜닉(TUNIC_TINT)으로 바뀌는 옷·갑옷 셀.
//   피부 (0,0) · 머리칼 (1,0) · 눈 (2,0) · 무기/장신구 금속(3,0) 은 절대 건드리지 않는다.
//   knight  : 붉은 망토(0,1)·리본(2,2) + 강철 갑옷(3,0·4,0·7,0·2,1·7,1) + 가죽 허리띠/패드(6,0)
//   ranger  : 초록/청록 튜닉(0,1·1,1) + 가죽 어깨·팔(5,0)·장갑(5,2)·끈(6,0)·바지(7,1)·부츠(3,2)  ← rogue.glb
//   mage    : 보라 로브(0,1) + 자락/바지(7,1) + 장식(2,2) + 소매 커프스(4,0) + 허리띠(5,0) + 부츠(3,2)
D.STARTER_CLOTH_CELLS=Object.freeze({knight:[[0,1],[2,2],[3,0],[4,0],[7,0],[1,1],[2,1],[7,1]],ranger:[[0,1],[1,1],[1,2],[2,2]],mage:[[0,1],[1,1],[2,1],[7,1],[1,2],[2,2]]});
D.STARTER_ARMOR_OFF_CELLS=Object.freeze({knight:[[0,1],[2,2],[3,0],[4,0],[7,0],[1,1],[2,1],[7,1],[6,0]],ranger:[[0,1],[1,1],[5,0],[5,2],[6,0],[7,1],[3,2]],mage:[[0,1],[7,1],[2,2],[1,1],[2,1],[1,2],[4,0],[5,0],[3,2]]});
D.STARTER_ARMOR_OFF_HIDE=Object.freeze({knight:['Knight_Helmet','Knight_Cape'],ranger:['Rogue_Cape'],mage:['Mage_Hat','Mage_Cape']});
function recolorStarterCloth(cls,rgba,w,h,tint,armorOff){
  const cells=armorOff?(D.STARTER_ARMOR_OFF_CELLS[cls]||D.STARTER_CLOTH_CELLS[cls]):D.STARTER_CLOTH_CELLS[cls];
  if(!cells||tint==null)return 0;
  const target=[(tint>>16)&255,(tint>>8)&255,tint&255];let count=0;
  for(const [cx,cy] of cells){
    for(let y=Math.floor(cy*h/4);y<Math.floor((cy+1)*h/4);y++)for(let x=Math.floor(cx*w/8);x<Math.floor((cx+1)*w/8);x++){
      const i=(y*w+x)*4;if(!rgba[i+3])continue;
      const r=rgba[i],g=rgba[i+1],b=rgba[i+2],high=Math.max(r,g,b),low=Math.min(r,g,b);
      // The knight uses neutral steel cells for helmet, torso, arms and legs.
      const armor=cls==='knight'&&!((cx===0&&cy===1)||(cx===2&&cy===2));
      /* v58: 갑옷 해제 때는 회색 금속(커프스 등)도 린넨으로 염색 · 색 틴트 때는 기존처럼 회색 셀 제외 */
      if(!armor&&high-low<(armorOff?12:18))continue;
      const shade=.32+.84*(high/255),white=Math.max(0,(high-205)/50)*.12;
      for(let k=0;k<3;k++){const recolored=target[k]*shade+255*white;rgba[i+k]=Math.round(Math.min(255,armor?recolored*.76+[r,g,b][k]*.24:recolored));}
      count++;
    }
  }return count;
}
D.recolorStarterCloth=recolorStarterCloth;
function starterClothTexture(cls,map,tint,armorOff){
  if(tint==null||!map?.image||typeof document==='undefined')return null;
  try{
    const im=map.image,w=im.width,h=im.height;if(!w||!h)return null;
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0,w,h);
    const p=ctx.getImageData(0,0,w,h);if(!recolorStarterCloth(cls,p.data,w,h,tint,armorOff))return null;
    ctx.putImageData(p,0,0);const tex=map.clone();
    // r149 clone shares Source with its parent. Assign a completely independent Source.
    // Setting tex.image directly would overwrite the GLB atlas and make default impossible to restore.
    if(THREE.Source)tex.source=new THREE.Source(canvas);else tex.image=canvas;
    tex.needsUpdate=true;return tex;
  }catch(e){return null;}
}
/* ================================================================ v52(?v=54): 달리며 공격 — 상체 공격 + 하체 달리기 레이어 블렌딩
   전신 1클립만 재생하면 달리다 공격할 때 다리가 멈춘다 → KayKit 리그 트랙을 부위별로 나눠
   하체(다리·골반·루트)는 Running_A/Idle, 상체(척추·팔·머리)는 Attack 클립을 동시에 재생한다. */
function _partClip(srcClip, part){
  try {
    if (!srcClip || !srcClip.tracks || !srcClip.tracks.length) return null;
    const tr = [];
    for (const t of srcClip.tracks) {
      const n = t.name || ''; const dot = n.lastIndexOf('.'); const bn = (dot > 0 ? n.slice(0, dot) : n).toLowerCase();
      if (part === 'upper') { if (/(spine|chest|neck|head|shoulder|upperarm|lowerarm|forearm|wrist|hand|elbow)/.test(bn) && !/(ik-foot|ik-toe|heel|knee|control-|roll)/.test(bn)) tr.push(t.clone()); }
      else { if (/(root|hips|upperleg|lowerleg|foot|toes?|knee|heel|control-|roll)/.test(bn)) tr.push(t.clone()); }
    }
    if (!tr.length) return null;
    return new THREE.AnimationClip((srcClip.name || 'clip') + '__' + part, srcClip.duration, tr);
  } catch (e) { return null; }
}
function _makeHeroLayer(api, mixer, acts){
  const P = { on: false, up: null, low: null, lowName: '', upper: {}, lower: {}, restarted: 0 };
  function partAct(name, part){
    const store = part === 'upper' ? P.upper : P.lower;
    if (store[name] !== undefined) return store[name];
    const src = acts[name]; if (!src || !src.getClip) { store[name] = null; return null; }
    const c = _partClip(src.getClip(), part); if (!c) { store[name] = null; return null; }
    let a = null; try { a = mixer.clipAction(c); } catch (e) { a = null; }
    store[name] = a; return a;
  }
  function fadeAllFull(except){
    for (const k in acts) { const a = acts[k]; if (!a || a === except) continue; try { if (a.isRunning && a.isRunning()) a.fadeOut(0.07); } catch (e) {} }
  }
  P.enter = function(upperName, atkTs, speed){
    const ua = partAct(upperName, 'upper'); if (!ua) return false;
    const la = partAct('Running_A', 'lower') || partAct('Run', 'lower'); if (!la) return false;
    fadeAllFull(null);
    try { ua.stop(); } catch (e) {}
    ua.reset(); ua.enabled = true; ua.setEffectiveWeight(1); ua.setEffectiveTimeScale(atkTs || 1);
    ua.setLoop(THREE.LoopOnce, 1); ua.clampWhenFinished = true; ua.fadeIn(0.05).play();
    const mts = Math.max(0.75, Math.min(1.4, (speed || 6) / 6.4));
    try { la.stop(); } catch (e) {}
    la.reset(); la.enabled = true; la.setEffectiveWeight(1); la.setEffectiveTimeScale(mts);
    la.setLoop(THREE.LoopRepeat, Infinity); la.clampWhenFinished = false; la.fadeIn(0.06).play();
    P.on = true; P.up = ua; P.low = la; P.lowName = 'Running_A';
    /* v114: 서바이벌 등 _layer.enter 를 직접 부르는 경로도 같은 3연타 절차 모션을 발동 (hero.attack 안에서는 _inAttack 로 무시) */
    try { if (api._onLayerEnter) api._onLayerEnter(upperName, atkTs || 1); } catch (e) {}
    return true;
  };
  P.setMove = function(moving, speed){
    if (!P.on) return;
    const want = moving ? 'Running_A' : 'Idle';
    const mts = Math.max(0.75, Math.min(1.4, (speed || 6) / 6.4));
    if (P.lowName !== want) {
      const la = partAct(want, 'lower') || partAct(moving ? 'Run' : 'Idle', 'lower');
      if (la) {
        try { P.low && P.low.fadeOut(0.07); } catch (e) {}
        try { la.stop(); } catch (e) {}
        la.reset(); la.enabled = true; la.setEffectiveWeight(1); la.setEffectiveTimeScale(moving ? mts : 1);
        la.setLoop(THREE.LoopRepeat, Infinity); la.clampWhenFinished = false; la.fadeIn(0.07).play();
        P.low = la; P.lowName = want;
      }
    } else if (moving && P.low) { try { P.low.setEffectiveTimeScale(mts); } catch (e) {} }
  };
  P.off = function(){
    if (!P.on) return;
    try { P.up && P.up.fadeOut(0.08); } catch (e) {}
    try { P.low && P.low.fadeOut(0.08); } catch (e) {}
    P.on = false; P.up = null; P.low = null; P.lowName = '';
  };
  api._layer = P;
  api.inLayered = function(){ return !!P.on; };
  return P;
}
function _curPlayerSpeed(){
  try { const m = D.app && D.app.mode; if (m === 'dungeon') return (W.dungeon && W.dungeon.player && W.dungeon.player.speed) || 0; if (m === 'field') return (W.field && W.field.player && W.field.player.speed) || 0; } catch (e) {}
  return 0;
}
function _curPlayerMoving(){ return _curPlayerSpeed() > 0.8; }

/* ================================================================ v114(#57894·#57905): 3연타 콤보 모션 · 타격감 엔진
   · 1타 가로베기 → 2타 올려베기/찌르기 → 3타 회전/점프 강타 — 모든 클래스·모드(필드·던전·서바이벌) 공용 3사이클
   · GLB 보유 전투 클립 자동 매핑(pickComboMotion) + 절차적 기울임·회전·점프·스쿼시&스트레치(comboPose)
   · 3타 피니시: 바닥 충격파 링 2겹·스파크 + 히트스톱(20~40ms)·마이크로 카메라 쉐이크·적 넉백 바운스
   · 대시/회피 기울임 · 피격 반동 · CPL_HAPTICS.play('hit'|'crit') · CPL_POP.show(...) 안전 옵셔널 연동 */
var COMBO3_MAX = 3;
var COMBO3_WINDOW_MS = 950;
var COMBO3_KO = { 1: '가로베기', 2: '올려베기', 3: '회전 강타' };

/* (무기 카테고리, 3연타 단계) → GLB 보유 클립 우선순위. acts 에 없는 클립은 건너뛰고 다음 후보/기본 Attack 으로 폴백 */
var COMBO_CLIP_CANDS = {
  sword: {
    1: ['1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Slice_Diagonal', '2H_Melee_Attack_Slice', '1H_Melee_Attack_Chop', 'Attack'],
    2: ['1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Stab', '1H_Melee_Attack_Chop', '2H_Melee_Attack_Slice', 'Attack2'],
    3: ['1H_Melee_Attack_Chop', '2H_Melee_Attack_Chop', '1H_Melee_Attack_Stab', '1H_Melee_Attack_Slice_Horizontal', 'Attack3']
  },
  dagger: {
    1: ['1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Stab', 'Attack'],
    2: ['1H_Melee_Attack_Stab', '1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', 'Attack2'],
    3: ['1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Slice_Horizontal', 'Attack3']
  },
  heavy: {
    1: ['2H_Melee_Attack_Slice', '2H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Horizontal', 'Attack'],
    2: ['2H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', '2H_Melee_Attack_Slice', 'Attack2'],
    3: ['2H_Melee_Attack_Spin', '2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice', 'Attack3']
  },
  fist: {
    1: ['1H_Melee_Attack_Stab', '1H_Melee_Attack_Slice_Horizontal', 'Attack'],
    2: ['1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', 'Attack2'],
    3: ['1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Chop', '1H_Melee_Attack_Stab', 'Attack3']
  },
  staff: {
    1: ['Spellcast_Shoot', 'Spellcast_Raise', 'Spellcasting', 'Attack'],
    2: ['Spellcast_Raise', 'Spellcasting', 'Spellcast_Shoot', 'Attack2'],
    3: ['Spellcasting', 'Spellcast_Raise', 'Throw', 'Spellcast_Shoot', 'Attack3']
  },
  bow: {
    1: ['CPL_CrossbowShot', 'Attack'],
    2: ['CPL_CrossbowShot', 'Attack2'],
    3: ['CPL_CrossbowShot', 'Attack3']
  }
};
function pickComboMotion(key, step, acts) {
  if (!acts) return 'Attack';
  var tbl = COMBO_CLIP_CANDS[key] || COMBO_CLIP_CANDS.sword;
  var cands = tbl[step] || [];
  for (var i = 0; i < cands.length; i++) { if (acts[cands[i]]) return cands[i]; }
  var fb = ['Attack', 'Attack2', 'Attack3'][Math.max(0, Math.min(2, (step | 0) - 1))];
  return acts[fb] ? fb : 'Attack';
}
function comboVariant(key, step) {
  if (key === 'dagger') return step === 2 ? 'thrust' : 'slash';
  if (key === 'staff') return 'cast';
  if (key === 'bow') return 'shot';
  if (key === 'fist') return 'punch';
  return 'slash';
}
function _kindForKey(wk) { return wk === 'staff' ? 'magic' : wk === 'bow' ? 'bolt' : 'melee'; }

function _nowMs(){ try { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); } catch (e) { return Date.now(); } }
function _clamp01(v){ return v < 0 ? 0 : v > 1 ? 1 : v; }
function _easeOut3(t){ t = _clamp01(t); return 1 - Math.pow(1 - t, 3); }
function _easeInOut2(t){ t = _clamp01(t); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
function _seg01(u, a, b){ return _clamp01((u - a) / Math.max(1e-6, b - a)); }

/* ================================================================ v151(#66734): 본게임 3연타 재설계 — '중간에 피하는 듯한' 동작 교정
   실기기 제보: "본게임 연속기가 무슨 중간에 왜 피하는거 같아 그리고 동작도 좀 크게…"
   원인(수치 확인): ① 3타 comboPose 가 공중 도약(0.62m)+360° 회전을 넣었는데 대부분의 3타 클립(1H_Melee_Attack_Chop 등)은 'Spin' 이 아니라
     spin=1 로 들어와 → 회피 구르기 같은 공중 회전이 됐다. ② 2타 '올려베기' 가 pitch −0.30(뒤로 젖힘)+y +0.26(홉)+yaw +0.58(45° 틀기)로
     뒤로 피하는 동작처럼 보였다. ③ 스윙 중 실제 전진(step-in)이 없어 GLB 클립 windup(hips z −0.18m 뒤로 당김)이 매 타수 '뒤로 빠지는' 인상을 줬다.
     ④ 궤적 폭(±0.98rad)·스쿼시(0.07)·히트스톱(0.022s)이 작아 호쾌함이 부족했다.
   교정: 3연타 모두 발은 땅에(공중 홉·360° 회전 0), 상체는 항상 앞으로 실리고, 타수마다 앞으로 step-in + 큰 회전 + 명확한 히트스톱. */
var COMBO_STEP_IN = { 1: 0.34, 2: 0.46, 3: 0.82, skill: 0.55, rangedMul: 0.25 };
var COMBO_HITSTOP = { 1: 0.045, 2: 0.06, 3: 0.10, skill: 0.105 };
var COMBO_BIG = { 1: 1.35, 2: 1.35, 3: 1.35, skill: 1.55 };
W.ComboStepIn = COMBO_STEP_IN; W.ComboHitstop = COMBO_HITSTOP; W.ComboPoseBig = COMBO_BIG;
function comboStepDist(type, step, kind){
  var d = 0;
  if (type === 'skill') d = COMBO_STEP_IN.skill;
  else if (type === 'atk') d = step >= 3 ? COMBO_STEP_IN[3] : (step === 2 ? COMBO_STEP_IN[2] : COMBO_STEP_IN[1]);
  if (kind === 'magic' || kind === 'bolt') d *= COMBO_STEP_IN.rangedMul;
  return d;
}

/* 스윙 타임라인(u 0..1) → 절차적 포즈 { yaw, pitch, roll, y, sx, sy, sz }. 브라우저 없이 수치 검증 가능한 순수 함수 */
function comboPose(sw, u) {
  var pose = { yaw: 0, pitch: 0, roll: 0, y: 0, sx: 1, sy: 1, sz: 1 };
  u = _clamp01(u);
  if (u <= 0 || u >= 1) return pose;
  if (sw.type === 'dash') {
    var ddir = sw.variant === 'back' ? -1 : 1;
    var dk = _easeOut3(_seg01(u, 0, 0.35)) * (1 - _easeInOut2(_seg01(u, 0.35, 1)));
    pose.pitch = ddir * 0.42 * dk; pose.y = -0.06 * dk;
    pose.sy = 1 - 0.05 * dk; pose.sx = 1 + 0.04 * dk; pose.sz = 1 + 0.04 * dk;
    return pose;
  }
  if (sw.type === 'hurt') {
    var hk = _easeOut3(_seg01(u, 0, 0.25)) * (1 - _easeInOut2(_seg01(u, 0.25, 1)));
    pose.pitch = -0.46 * hk; pose.roll = 0.12 * hk; pose.y = -0.05 * hk;
    pose.sy = 1 - 0.14 * hk; pose.sx = 1 + 0.10 * hk; pose.sz = 1 + 0.10 * hk;
    return pose;
  }
  var kind = sw.kind || 'melee';
  var variant = sw.variant || 'slash';
  var ranged = kind === 'magic' || kind === 'bolt';
  var step = sw.step || 1;
  var big = sw.type === 'skill' ? COMBO_BIG.skill : (COMBO_BIG[step] || COMBO_BIG[1]);
  if (step <= 1) {
    /* 1타 가로베기 — 오른쪽으로 크게 감았다가(yaw +) 왼쪽으로 호쾌하게 가로쓸기(yaw −), 발은 땅, 상체는 앞으로
       v162(#68665) 무기 바닥 꽂힘 완치: 몸통 앞숙임 pitch 0.34→0.09 · 가라앉기 y 0.10→0.035 (big 1.35 곱해도 최대 0.12 rad·4.7cm)
       — 공격 궤적은 GLTF 클립과 char-anims 오버레이가 담당하고 comboPose 는 리듬(요·롤·스쿼시)만 얹는다. */
    var w1 = _easeOut3(_seg01(u, 0, 0.26));
    var s1 = _easeOut3(_seg01(u, 0.26, 0.56));
    var r1 = _easeInOut2(_seg01(u, 0.56, 1));
    var k1 = 1 - r1;
    pose.yaw = (1.02 * w1 * (1 - s1) - 1.55 * s1) * k1 * big * (ranged ? 0.45 : 1);
    pose.roll = (0.24 * w1 - 0.46 * s1) * k1 * big;
    pose.pitch = (0.02 * w1 + 0.09 * s1) * k1 * big;                 /* 항상 앞으로(+): 뒤로 젖힘 0 · 과숙임 0 */
    pose.y = -0.035 * big * Math.sin(Math.PI * _seg01(u, 0, 0.72));   /* 살짝 낮게 파고드는 딥 — 위로 뜨지 않는다 */
    var st1 = Math.sin(Math.PI * s1) * 0.12 * big;
    pose.sy = 1 + st1; pose.sx = 1 - st1 * 0.55; pose.sz = pose.sx;
    return pose;
  }
  if (step === 2) {
    /* 2타 올려베기 / 찌르기(단검) — 발은 땅에, 상체를 앞으로 실으며 크게 쓸어올림(뒤로 젖힘·홉 0)
       v162(#68665): 몸통 앞숙임·가라앉기를 1/8 수준으로 억제(무기 끝이 바닥을 뚫지 않는다). */
    var w2 = _easeOut3(_seg01(u, 0, 0.28));
    var s2 = _easeOut3(_seg01(u, 0.28, 0.60));
    var r2 = _easeInOut2(_seg01(u, 0.60, 1));
    var k2 = 1 - r2, down = w2 * (1 - s2), up = s2;
    if (variant === 'thrust') {
      pose.pitch = (0.02 * down + 0.10 * up) * k2 * big;
      pose.yaw = (0.62 * down - 0.86 * up) * k2 * big * (ranged ? 0.5 : 1);
      pose.roll = (0.16 * down - 0.22 * up) * k2 * big;
      pose.y = (-0.02 * down - 0.04 * up) * k2 * big;
      pose.sy = 1 + (0.08 * up - 0.10 * down) * k2 * big;
      pose.sx = 1 + (0.05 * down - 0.04 * up) * k2 * big;
      pose.sz = 1 + 0.16 * Math.sin(Math.PI * s2) * k2 * big;
    } else {
      pose.pitch = (0.02 * down + 0.08 * up) * k2 * big;            /* 항상 앞으로: 웅크림 → 앞으로 실린 올려베기 (뒤로 젖힘 0) */
      pose.roll = (-0.22 * down + 0.44 * up) * k2 * big;
      pose.yaw = (-0.98 * down + 1.12 * up) * k2 * big * (ranged ? 0.55 : 1);
      pose.y = (-0.04 * down - 0.02 * up) * k2 * big;               /* 아래로만: 위로 홉 0 · 가라앉기 억제 */
      pose.sy = 1 + (-0.18 * down + 0.18 * up) * k2 * big;
      pose.sx = 1 + (0.12 * down - 0.10 * up) * k2 * big;
      pose.sz = pose.sx;
    }
    return pose;
  }
  /* 3타 — 실제 회전 클립(2H_Melee_Attack_Spin 등)만 지상 회전 보강, 나머지는 전진 내려꽂기 강타(공중 360° 회전·점프 제거) */
  if (sw.spinClip) {
    var w3s = _easeOut3(_seg01(u, 0, 0.22));
    var hitS = _easeOut3(_seg01(u, 0.22, 0.58));
    var recS = _easeInOut2(_seg01(u, 0.58, 1));
    var kS = 1 - recS;
    /* v162(#68665): 회전 클립에서는 몸통을 거의 세운다(pitch 최대 0.08·y 최대 -0.054) — 회전은 클립이 담당 */
    pose.y = (-0.03 * w3s * (1 - hitS) - 0.015 * hitS) * kS * big;
    pose.pitch = (0.02 * w3s * (1 - hitS) + 0.08 * hitS) * kS * big;
    pose.roll = 0.22 * Math.sin(Math.PI * hitS) * kS * big;
    var stS = Math.sin(Math.PI * hitS) * 0.12 * big * kS;
    pose.sy = 1 + stS; pose.sx = 1 - stS * 0.55; pose.sz = pose.sx;
    return pose;
  }
  /* 전진 내려꽂기 강타 — 무기를 위로 치켜들며 웅크렸다가(발은 땅) 앞으로 무겁게 내려꽂는다
     v162(#68665) 무기 바닥 꽂힘 완치: 앞숙임을 +1.00hit(big 곱 1.05 rad=60°!) → +0.24hit(big 곱 0.19 rad=11°),
     가라앉기 -0.24big(≈-0.32m) → -0.055big(≈-0.07m). 내려오는 무기 궤적은 GLTF 클립 · char-anims 가 만든다. */
  var w3 = _easeOut3(_seg01(u, 0, 0.24));
  var air = _seg01(u, 0.24, 0.58);
  var hit = _easeOut3(air);
  var rec3 = _easeInOut2(_seg01(u, 0.58, 1));
  var k3 = 1 - rec3;
  if (u < 0.24) {
    pose.y = -0.04 * w3 * big;
    pose.pitch = -0.08 * w3 * big;                                    /* 치켜드는 젖힘일 뿐 발은 땅(점프 0) */
    pose.yaw = 0.35 * w3 * big * (ranged ? 0.5 : 1);
    pose.roll = -0.10 * w3 * big;
    pose.sy = 1 - 0.20 * w3 * big; pose.sx = 1 + 0.13 * w3 * big; pose.sz = pose.sx;
    return pose;
  }
  var wind = 1 - hit;
  var sq3 = (-0.20 * wind + Math.sin(Math.PI * air) * 0.16 - hit * 0.28) * k3 * big;
  pose.y = (-0.04 - 0.015 * hit) * k3 * big;
  pose.pitch = (-0.08 + 0.24 * hit) * k3 * big;                       /* 내려꽂을 때 +0.16×big 앞으로 — 몸통은 세운 채 */
  pose.yaw = (0.35 - 0.77 * hit) * k3 * big * (ranged ? 0.5 : 1);
  pose.roll = (-0.10 + 0.26 * hit) * k3 * big;
  pose.sy = 1 + sq3; pose.sx = 1 - sq3 * 0.6; pose.sz = pose.sx;
  return pose;
}
W.comboPose = comboPose;
W.comboStepDist = comboStepDist;

/* ---------- 모션 루트(회전·점프·스쿼시 전담 노드) — 그룹(루프가 매 프레임 덮어씀)과 분리 ---------- */
function _initMotionRuntime(api, node, baseY, baseScale) {
  if (!node) return null;
  var mr = { node: node, bx: node.position.x, by: baseY, bz: node.position.z, bs: baseScale };
  try { node.rotation.order = 'YXZ'; } catch (e) {}
  api._mr = mr;
  api._motionFx = api._motionFx || [];
  api._mrDirty = false;
  if (!api._combo3) api._combo3 = { step: 0, at: 0 };
  if (api._swing === undefined) api._swing = null;
  api._onLayerEnter = function (name, ts) {
    /* 서바이벌 레이어 공격은 hero.attack 을 거치지 않고 _layer.enter 를 직접 부른다 → 같은 3연타 모션을 발동 */
    if (this._inAttack) return;
    var now = _nowMs();
    if (now - (this._lastSwingAt || 0) < 45) return;
    var step = _advanceCombo3(this, now);
    var dur = 0.34;
    try {
      var a = this.acts && this.acts[name]; var c = a && a.getClip ? a.getClip() : null;
      if (c && c.duration > 0) dur = Math.max(0.2, Math.min(1.2, c.duration / Math.max(0.5, ts || 1)));
    } catch (e) {}
    var wk = this._weaponKey || 'sword';
    _beginSwing(this, { type: 'atk', step: step, dur: dur, kind: _kindForKey(wk), variant: comboVariant(wk, step), motion: name, noSpin: /spin/i.test(String(name || '')) });
  };
  return mr;
}
function _applyMotionRoot(mr, pose) {
  var n = mr.node;
  n.position.set(mr.bx, mr.by + pose.y, mr.bz);
  n.rotation.set(pose.pitch, pose.yaw, pose.roll);
  n.scale.set(mr.bs * pose.sx, mr.bs * pose.sy, mr.bs * pose.sz);
}
function _resetMotionRoot(mr) {
  var n = mr.node;
  n.position.set(mr.bx, mr.by, mr.bz);
  n.rotation.set(0, 0, 0);
  n.scale.set(mr.bs, mr.bs, mr.bs);
}
function _advanceCombo3(api, now) {
  now = now || _nowMs();
  var c = api._combo3 || (api._combo3 = { step: 0, at: 0 });
  var chained = c.step > 0 && (now - c.at) < COMBO3_WINDOW_MS && (now - c.at) >= 0;
  c.step = chained ? (c.step % COMBO3_MAX) + 1 : 1;
  c.at = now;
  return c.step;
}
function _beginSwing(api, opt) {
  opt = opt || {};
  var dur = Math.max(0.12, opt.dur || 0.34);
  var isSkill = opt.type === 'skill';
  var _swType = opt.type || 'atk';
  var sw = {
    type: _swType, step: opt.step || 0, dur: dur, t: 0,
    kind: opt.kind || 'melee', variant: opt.variant || 'slash', motion: opt.motion || null,
    spin: opt.noSpin ? 0 : 1, spinMul: opt.spinMul || 1,
    /* v151: 실제 회전 클립(2H_Melee_Attack_Spin 등)만 지상 회전 보강 — 비회전 클립에 공중 360° 회전을 씌우지 않는다 */
    spinClip: /spin/i.test(String(opt.motion || '')),
    /* v151: 스윙 중 앞으로 내딛는 거리(step-in, m) — _heroMotionTick 이 프레임마다 진행시킨다 (뒤로 되돌림 0) */
    stepDist: (_swType === 'atk' || _swType === 'skill') ? comboStepDist(_swType, opt.step || 0, opt.kind || 'melee') : 0,
    stepped: 0,
    impactAt: opt.impactAt != null ? opt.impactAt : ((isSkill || opt.step === 3) ? 0.62 : 0),
    impactDone: false, preview: !!opt.preview
  };
  api._swing = sw;
  api._lastSwingAt = _nowMs();
  if (sw.type === 'atk' && !sw.preview) _v143Slash(api, sw);
  if (isSkill && !sw.preview) _v143Slash(api, sw);
  return sw;
}

/* ---------- CPL_HAPTICS · CPL_POP 안전 옵셔널 연동 ---------- */
/* v142: audio.js impact()/whoosh() 가 무기별 레이어를 고를 수 있게 _weaponKey → audio.js 키로 바꿔 넘긴다 */
var AUDIO_WEAPON = { sword: 'sword_1handed', dagger: 'dagger', heavy: 'axe_2handed', staff: 'staff', bow: '', fist: '' };
function _audioWeapon(h) {
  try { var wk = (h && h._weaponKey) || 'sword'; return Object.prototype.hasOwnProperty.call(AUDIO_WEAPON, wk) ? AUDIO_WEAPON[wk] : ''; } catch (e) { return ''; }
}
W.audioWeaponKey = function(h){ return _audioWeapon(h); };
var HIT_PUNCH_T = 0.12;
/* v142: 적중 순간 모션 루트 스케일 펀치(1 + amp) — 남은 시간 t 에 비례해 줄어든다. 순수 함수로 노출(테스트용) */
function _hitPunchMul(amp, t) {
  var k = Math.max(0, Math.min(1, (t || 0) / HIT_PUNCH_T));
  return 1 + Math.max(0, amp || 0) * k;
}
W.hitPunchMul = _hitPunchMul;
function _hapticsPlay(kind) {
  /* v182: 전 게임 통합 타격감 엔진 CPL.Feel — 묵직한 패턴 + 마이크로 셰이크 + 가장자리 플래시 */
  try {
    var _F = (typeof window !== 'undefined' && window.CPL && window.CPL.Feel) || null;
    if (_F && typeof _F.pulse === 'function') {
      var _k = kind === 'crit' ? 'crit' : kind === 'hit' ? 'hit' : kind === 'dodge' ? 'tap' : kind === 'levelup' ? 'levelUp' : (kind || 'tap');
      var _o = { src: 'hero.' + (kind || 'tap') };
      if (kind === 'dodge') { _o.shake = 1.6; _o.shakeMs = 70; }
      if (kind === 'crit') { _o.hitstop = 24; }
      if (_F.pulse(_k, _o)) return true;
    }
  } catch (e) {}
  try { if (typeof window !== 'undefined' && window.CPL_HAPTICS && typeof window.CPL_HAPTICS.play === 'function') { if (window.CPL_HAPTICS.play(kind)) return true; } } catch (e) {}
  try { if (D.game && D.game.settings && D.game.settings.vibration !== false && typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(kind === 'crit' ? 22 : kind === 'hit' ? 12 : 8); } catch (e) {}
  return false;
}
function _popWorld(text, sub, kind, x, y, z, cam) {
  try {
    var P = (typeof window !== 'undefined') ? window.CPL_POP : null;
    if (!P || typeof P.show !== 'function') return false;
    var vw = (typeof window !== 'undefined' && window.innerWidth) || 390;
    var vh = (typeof window !== 'undefined' && window.innerHeight) || 844;
    var sx = null, sy = null;
    try {
      cam = cam || (W.field && W.field.cam) || (W.dungeon && W.dungeon.cam) || null;
      if (cam && cam.isCamera && THREE && THREE.Vector3) {
        var v = new THREE.Vector3(x, y, z).project(cam);
        if (isFinite(v.x) && isFinite(v.y)) { sx = (v.x * 0.5 + 0.5) * vw; sy = (-v.y * 0.5 + 0.5) * vh; }
      }
    } catch (e) {}
    if (sx == null) { sx = vw / 2; sy = vh * 0.42; }
    P.show(text, sub || '', kind || 'crit', sx, sy);
    return true;
  } catch (e) { return false; }
}

/* ================================================================ v161 병렬 1 — 타격 3D 로우폴리 메쉬 이펙트 (#44182)
   2D 별 스티커(CPL_POP · #v108ComboBadge)와 평면 별 스프라이트 버스트(fx.burst star_08)를 대신하는
   LowPolyVFX 각진 3D 파편 불티. 엔진 미탑재/씬 없음이면 무해 no-op(예외 0). */
var _LP_THEME = { knight: 'holy', paladin: 'holy', cleric: 'holy', barbarian: 'fire', mage: 'arcane', witch: 'arcane', rogue: 'shadow', ninja: 'shadow', blackknight: 'shadow', vampire: 'shadow', ranger: 'earth', druid: 'earth' };
/* v161(#44182): 실제 적중 좌표 → 이펙트 기준점 + 스냅 각도 (순수 함수 · 회귀 테스트용 노출) */
function _hitAnchor(px, pz, facing, contact) {
  var cx = (contact && contact.x != null) ? +contact.x : px + Math.sin(facing) * 1.2;
  var cz = (contact && contact.z != null) ? +contact.z : pz + Math.cos(facing) * 1.2;
  var ang = facing, snapped = false;
  if (contact && contact.x != null && contact.z != null) {
    var dx = cx - px, dz = cz - pz;
    if (dx * dx + dz * dz > 0.0025) { ang = Math.atan2(dx, dz); snapped = Math.abs(ang - facing) > 1e-6; }
  }
  return { x: cx, z: cz, angle: ang, snapped: snapped };
}
W._hitAnchor = _hitAnchor;
function _lpVfx(scene, x, y, z, cls, strong, plain) {
  try {
    var LP = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : ((D && D.LowPolyVFX) || null);
    if (!LP || !scene || x == null || z == null) return 0;
    try { LP.attach(scene); } catch (e) {}
    var theme = _LP_THEME[cls || 'knight'] || 'holy';
    var cols = null; try { var TH = LP.THEMES && LP.THEMES[theme]; cols = (TH && TH.colors) || null; } catch (e) {}
    var n = 0;
    if (plain) { try { n += LP.sparks({ x: x, y: y != null ? y : 1.05, z: z }, { count: 3, size: 0.075, power: 0.8, life: 0.3, spread: 0.1, colors: cols || null }) | 0; } catch (e) {} return n; }
    try { n += LP.sparks({ x: x, y: y != null ? y : 1.05, z: z }, { count: strong ? 14 : 7, size: strong ? 0.17 : 0.115, power: strong ? 1.3 : 0.95, life: strong ? 1.1 : 0.9, spread: 0.14, colors: cols || null }) | 0; } catch (e) {}
    if (strong) { try { n += LP.smoke({ x: x, y: 0.24, z: z }, { count: 3, size: 0.32, power: 0.75, life: 0.75, spread: 0.28, colors: cols || null }) | 0; } catch (e) {} }
    return n;
  } catch (e) { return 0; }
}

/* ================================================================ v167 — 던전 영웅 스윙 Sakuga(2D 스프라이트) → LowPolyVFX 3D 로우폴리
   "2d 이펙트 다 걷어 낸다면서" — 던전 heroDungeonStrike 가 던전 씬에 D.Sakuga.play/hit 로 2D 스프라이트를 얹던 잔여분.
   초승달 검기 리본(slashRibbon) · 불티(sparks) · 충격파(V144VFX.shockwave) 로 교체. 처리했으면 true.
   LowPolyVFX 미탑재(단독 로드·구형·Node 테스트)에서는 false → 기존 Sakuga 폴백(안전 강등 계약). */
var _DG_SAK3D_COL = { impact_amber: 0xffd45e, azure_steel: 0x9fe8ff, crimson_fury: 0xff6a4a, void_violet: 0xc78bff, stone_dust: 0xd8c2a0 };
var _DG_SAK3D_SLASH = { slash_horizontal: 1, slash_cross: 1, slash_rising: 1, slash_overhead: 1, slash_spin: 1, thrust_pierce: 1 };
function _heroLp3d() {
  try {
    var LP = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : ((D && D.LowPolyVFX) || null);
    if (!LP || typeof LP.attach !== 'function' || typeof LP.slashRibbon !== 'function' || typeof LP.sparks !== 'function') return null;
    return LP;
  } catch (e) { return null; }
}
/* v170(44508·#70417) — 레벨 비례 VFX 스케일 + 기본 공격 담백 규칙
   Lv.1~2: 0.52× (절제) · Lv.3~5: 0.75→0.88× · Lv.6+: 1.0→1.25× (풀 이펙트) — 스킬/ULT 에만 적용, 기본 공격은 항상 담백 */
W._vfxLevelK = function (lv) {
  lv = +lv || 1;
  if (lv <= 2) return 0.52;
  if (lv <= 3) return 0.75;
  if (lv <= 4) return 0.80;
  if (lv <= 5) return 0.88;
  if (lv <= 6) return 1.0;
  return Math.min(1.25, 1.0 + (lv - 6) * 0.05);
};
W._vfxLevelNow = function () { try { var g = D.game && D.game.hero; return (g && g.lvl) || 1; } catch (e) { return 1; } };
W._vfxLevelScale = function () { return W._vfxLevelK(W._vfxLevelNow()); };
function _heroSak3D(scene, effect, o) {
  try {
    var LP = _heroLp3d(); if (!LP || !scene) return false;
    o = o || {}; var x = +o.x || 0, y = o.y == null ? 1.1 : +o.y, z = +o.z || 0;
    var col = _DG_SAK3D_COL[o.pal] != null ? _DG_SAK3D_COL[o.pal] : 0xffd45e;
    var plain = !!o.plain;   /* v170(#70417): 기본 공격(1·2·3타) = 얇은 단일 아크 + 작은 스파크 2~3 + 가벼운 흔들림만 */
    var lk = plain ? 0.5 : (o.levelK != null ? Math.max(0.35, Math.min(1.25, +o.levelK || 1)) : (W._vfxLevelScale ? W._vfxLevelScale() : 1));
    var size = Math.max(0.4, +o.size || 2.4);
    LP.attach(scene);
    if (_DG_SAK3D_SLASH[effect]) {
      /* v168: dir(월드 yaw) 우선 — 필드 3연타·스킬 검기가 플레이어가 보는 방향으로 휘둘러진다 */
      var dir = o.dir != null ? +o.dir : ((o.rot != null ? +o.rot : 0) + (o.flip ? Math.PI : 0));
      if (plain) {
        var pr = Math.max(0.42, Math.min(1.30, 0.50 + size * 16 / 100));
        LP.slashRibbon({ x: x, y: y - 0.12, z: z }, dir, { radius: pr, width: 0.13, arc: 1.85, life: 0.15, color: col, color2: 0xffffff, opacity: 0.66 });
        try { LP.sparks({ x: x + Math.sin(dir) * 0.35, y: y, z: z + Math.cos(dir) * 0.35 }, { count: 2, size: 0.075, power: 0.75, life: 0.22, spread: 0.10, colors: [col, 0xffffff] }); } catch (e) {}
        return true;
      }
      LP.slashRibbon({ x: x, y: y - 0.15, z: z }, dir, { radius: Math.max(0.5, Math.min(4.5, size * 0.42 * lk)), width: Math.max(0.25, Math.min(1.2, size * 0.16 * lk)), arc: effect === 'slash_spin' ? 4.6 : 2.2, life: effect === 'slash_spin' ? 0.34 : 0.24, color: col, color2: 0xffffff, opacity: 0.88 });
      try { LP.sparks({ x: x + Math.sin(dir) * size * 0.22, y: y, z: z + Math.cos(dir) * size * 0.22 }, { count: Math.max(2, Math.round(4 * lk)), size: 0.12 * lk, power: 0.95, life: 0.32, spread: 0.18, colors: [col, 0xffffff], levelK: lk }); } catch (e) {}
      return true;
    }
    if (effect === 'critical_hit' || effect === 'hit_spark_heavy' || effect === 'hit_spark_light' || effect === 'impact_splash') {
      var heavy = effect !== 'hit_spark_light';
      if (plain) { LP.sparks({ x: x, y: y, z: z }, { count: 3, size: 0.08, power: 0.85, life: 0.24, spread: 0.12, colors: [col, 0xffffff] }); return true; }
      LP.sparks({ x: x, y: y, z: z }, { count: Math.max(2, Math.round((heavy ? 8 : 5) * lk)), size: 0.16 * lk, power: heavy ? 1.2 : 1.05, life: 0.42, spread: 0.22, colors: [col, 0xffffff], levelK: lk });
      return true;
    }
    if (effect === 'ground_slam' || effect === 'ko_finisher') {
      if (plain) return true;
      try { var V14 = D.V144VFX; if (V14 && V14.shockwave) V14.shockwave(scene, x, z, { color: col, r0: 0.3, r1: Math.max(1.6, Math.min(6.5, size * 0.55 * lk)), life: 0.45, opacity: 0.85, y: 0.55 }); } catch (e) {}
      LP.sparks({ x: x, y: Math.max(0.5, y * 0.5), z: z }, { count: Math.max(2, Math.round((effect === 'ko_finisher' ? 12 : 8) * lk)), size: 0.17 * lk, power: 1.25, life: 0.5, spread: 0.3, colors: [col, 0xffffff], levelK: lk });
      try { LP.smoke({ x: x, y: 0.25, z: z }, { count: 3, size: 0.34, power: 0.8, life: 0.75, spread: 0.3, levelK: lk }); } catch (e) {}
      return true;
    }
    if (effect === 'dash_burst' || effect === 'landing_dust' || effect === 'guard_break') {
      try { LP.smoke({ x: x, y: Math.min(0.3, Math.max(0.12, y * 0.4)), z: z }, { count: Math.max(1, Math.round((effect === 'guard_break' ? 5 : 4) * lk)), size: 0.34, power: 0.85, life: 0.6, spread: 0.3, colors: [col, 0xf2e7cf], levelK: lk }); } catch (e) {}
      try { LP.sparks({ x: x, y: y, z: z }, { count: Math.max(1, Math.round((effect === 'guard_break' ? 7 : 4) * lk)), size: 0.13 * lk, power: 0.9, life: 0.34, spread: 0.2, colors: [col, 0xffffff], levelK: lk }); } catch (e) {}
      return true;
    }
    if (effect === 'charge_aura') {
      try { LP.sparks({ x: x, y: y, z: z }, { count: Math.max(2, Math.round(9 * lk)), size: 0.15 * lk, power: 1.0, life: 0.5, spread: Math.min(0.6, 0.2 + size * 0.08), colors: [col, 0xffffff], levelK: lk }); } catch (e) {}
      return true;
    }
    LP.sparks({ x: x, y: y, z: z }, { count: Math.max(1, Math.round(6 * lk)), size: 0.15 * lk, power: 1.05, life: 0.4, spread: 0.2, colors: [col, 0xffffff], levelK: lk });
    return true;
  } catch (e) { return false; }
}
W._heroSak3D = _heroSak3D;   /* v168: 필드·스킬·드랍 공용 3D Sakuga 라우터 (v105·v143-skills 가 재사용) */

/* ---------- 히어로 로컬 VFX (v143: 평면 동그란 링 폐지 → 3D 검기 리본 · 방향성 스파크 · 환경 임팩트) ---------- */
function _v143Scene(api){ try { return (api.group && api.group.parent) || null; } catch (e) { return null; } }
function _v143SlashColor(sw, cls){
  if (sw.type === 'skill') return 0xffe066;
  if (sw.step === 3) return 0xffb347;
  if (sw.step === 2) return 0xffc24d;
  return cls === 'barbarian' ? 0xff9a7a : cls === 'rogue' || cls === 'ninja' || cls === 'vampire' ? 0x8ce690 : cls === 'mage' || cls === 'witch' || cls === 'blackknight' ? 0xb08cff : cls === 'ranger' ? 0x7fe0c0 : 0x8fd0ff;
}
function _v143Pal(cls){ try { return (D.Sakuga && D.Sakuga.palForClass) ? D.Sakuga.palForClass(cls) : 'azure_steel'; } catch (e) { return 'azure_steel'; } }
/* v143: 평면 링 검기 제거 → CPL.V143VFX 3D 리본(스윕 테이퍼드 메시 + 흰 코어→스킬색 그라디언트) */
function _v143Slash(api, sw) {
  try {
    var scene = _v143Scene(api); var V = D.V143VFX; if (!scene || !V || !V.slash) return;
    var cls = api.cls || 'knight', wk = api._weaponKey || 'sword';
    var isSkill = sw.type === 'skill';
    var fin = sw.step === 3 || isSkill;
    if (wk === 'bow' && !fin) return;                 /* 궁수 일반 화살: 기존 3D 화살·트레이서가 궤적 담당 */
    if (wk === 'staff' && !fin) return;               /* 마법사 일반 투사체: 기존 마법탄이 담당 */
    var p = api.group.position; var range = 2.6;
    try { var gg = W.heroGear && W.heroGear(); if (gg && gg.range) range = gg.range; } catch (e) {}
    var yaw0 = (api.group.rotation && api.group.rotation.y) || 0;
    var col0 = _v143SlashColor(sw, cls);
    if (!isSkill) {
      /* v170(#70417) 기본 공격(1·2·3타) = 완전 담백 — 얇고 짧은 단일 베기 아크 1줄만 (2겹 아크·십자·원형 파동·별 폭발 금지) */
      var psize = Math.max(1.5, Math.min(2.5, range * (sw.step === 3 ? 0.86 : 0.72)));
      V.slash(scene, { x: p.x, y: (p.y || 0) + 1.04, z: p.z, facing: yaw0, kind: sw.step === 2 ? 'diag' : 'h', color: col0, size: psize, width: 0.18, life: 0.15, owner: api, pal: _v143Pal(cls) });
      return;
    }
    /* MP 스킬 검기 — 레벨 비례 스케일(44508) + 2겹 아크 */
    var lk = W._vfxLevelScale ? W._vfxLevelScale() : 1;
    var size = Math.max(1.8, Math.min(5.2, (range * 1.16 + 0.9) * lk));
    var kind = (wk === 'heavy' || wk === 'staff') ? 'spin' : 'cross';
    V.slash(scene, { x: p.x, y: (p.y || 0) + 1.04, z: p.z, facing: yaw0, kind: kind, color: col0, size: size, width: Math.max(0.46, size * 0.30), life: 0.30, owner: api, pal: _v143Pal(cls) });
    var lowFx = false; try { lowFx = !!(V.effectiveCaps && V.effectiveCaps().low); } catch (e) {}
    if (!lowFx) {
      var fx2 = Math.sin(yaw0), fz2 = Math.cos(yaw0);
      V.slash(scene, { x: p.x + fx2 * 0.7, y: (p.y || 0) + 1.25, z: p.z + fz2 * 0.7, facing: yaw0, kind: kind, color: 0xfff4c2, size: size * 1.22, width: Math.max(0.6, size * 0.36), life: 0.40, owner: api, pal: _v143Pal(cls) });
    }
  } catch (e) {}
}
function _spawnSparks(api, x, y, z, n, color) {
  try {
    var scene = _v143Scene(api);
    if (scene && D.V143VFX && D.V143VFX.sparks) { if (D.V143VFX.sparks(scene, x, y, z, { count: n, color: color })) return; }
    if (!scene || !THREE || !THREE.OctahedronGeometry) return;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      var spd = 2.6 + Math.random() * 2.2;
      var geo = new THREE.OctahedronGeometry(0.085, 0);
      var mat = new THREE.MeshBasicMaterial({ color: i % 2 ? color : 0xfff3c4, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      var m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z); scene.add(m);
      api._motionFx.push({ kind: 'spark', mesh: m, geo: geo, mat: mat, t: 0, dur: 0.36 + Math.random() * 0.14, obj: { pos: { x: x, y: y, z: z }, vx: Math.cos(a) * spd, vy: 2.6 + Math.random() * 2.6, vz: Math.sin(a) * spd, size: 0.7 + Math.random() * 0.8 } });
    }
  } catch (e) {}
}
/* v143: 3타 피니셔·스킬 임팩트 — 바닥 링 2겹 대신 3D 바닥 균열 데칼 + 불기둥/빛기둥 + 방향성 스파크 */
function _v143FinisherImpact(api, sw) {
  try {
    var scene = _v143Scene(api); if (!scene) return;
    var p = api.group.position; var big = sw.type === 'skill';
    var cls = api.cls || 'knight'; var yaw = api.group.rotation.y || 0; var dx = Math.sin(yaw), dz = Math.cos(yaw);
    var col = _v143SlashColor(sw, cls); var pal = _v143Pal(cls);
    var ix = p.x + dx * (big ? 1.6 : 1.05), iz = p.z + dz * (big ? 1.6 : 1.05);
    var V = D.V143VFX;
    if (!big) {
      /* v170(#70417): 기본 공격 3타도 담백 — 바닥 균열·불기둥·원형 파동 0 · 작은 스파크 3 + 가벼운 흔들림만 */
      if (V && V.sparks) V.sparks(scene, ix, 1.0, iz, { count: 3, color: col, dirX: dx, dirZ: dz, up: 1.3 });
      if (!sw.preview) _startShake(api, 0.10, 0.05);
      return;
    }
    /* MP 스킬 임팩트 — 레벨 비례(44508) */
    var lk = W._vfxLevelScale ? W._vfxLevelScale() : 1;
    if (V && V.impact) {
      if (cls === 'mage' || cls === 'witch' || cls === 'druid') V.impact(scene, 'fire', ix, iz, { color: col, h: 5.2 * lk, r: 1.6 * lk, pal: pal, owner: api });
      else if (cls === 'paladin' || cls === 'cleric') { V.impact(scene, 'lightpillar', p.x, p.z, { color: 0xfff2c0, owner: api }); V.impact(scene, 'crack', ix, iz, { color: 0xffe08a, r: 3.2 * lk, pal: pal, owner: api }); }
      else if (cls === 'barbarian') { V.impact(scene, 'fire', ix, iz, { color: 0xff9a7a, h: 4.8 * lk, r: 1.7 * lk, pal: 'crimson_fury', owner: api }); V.impact(scene, 'crack', ix, iz, { color: 0xffb347, r: 3.2 * lk, pal: 'crimson_fury', owner: api }); }
      else V.impact(scene, 'crack', ix, iz, { color: col, r: 3.2 * lk, pal: pal, owner: api });
      V.sparks(scene, ix, 0.55, iz, { count: Math.max(4, Math.round(22 * lk)), color: col, dirX: dx, dirZ: dz, up: 3.4 });
    } else _spawnSparks(api, p.x, 0.3, p.z, Math.max(4, Math.round(18 * lk)), col);
    if (!sw.preview) _startShake(api, 0.34 + 0.12 * lk, 0.14 + 0.08 * lk);
  } catch (e) {}
}
function _tickHeroFx(api, dt) {
  var fxList = api._motionFx; if (!fxList || !fxList.length) return;
  for (var i = fxList.length - 1; i >= 0; i--) {
    var fx = fxList[i]; fx.t += dt;
    var u = fx.dur > 0 ? Math.min(1, fx.t / fx.dur) : 1;
    if (fx.kind === 'spark') {   /* v143: 'ring' · 'arc'(평면 링) 종류는 폐지 — 3D 리본/임팩트는 CPL.V143VFX 가 담당 */
      var o = fx.obj; o.pos.x += o.vx * dt; o.pos.y += o.vy * dt; o.pos.z += o.vz * dt; o.vy -= 11 * dt;
      fx.mesh.position.set(o.pos.x, Math.max(0.05, o.pos.y), o.pos.z);
      fx.mesh.rotation.x += dt * 9; fx.mesh.rotation.y += dt * 7;
      fx.mesh.scale.setScalar(Math.max(0.01, o.size * (1 - u * 0.8)));
      fx.mat.opacity = 0.95 * (1 - u * u);
    }
    if (u >= 1) {
      try { if (fx.holder && fx.holder.removeFromParent) fx.holder.removeFromParent(); else if (fx.mesh && fx.mesh.removeFromParent) fx.mesh.removeFromParent(); } catch (e) {}
      try { if (fx.geo && fx.geo.dispose) fx.geo.dispose(); } catch (e) {}
      try { if (fx.mat && fx.mat.dispose) fx.mat.dispose(); } catch (e) {}
      fxList.splice(i, 1);
    }
  }
}
function _clearHeroFx(api) {
  var fxList = api && api._motionFx; if (!fxList) return;
  for (var i = fxList.length - 1; i >= 0; i--) {
    var fx = fxList[i];
    try { if (fx.holder && fx.holder.removeFromParent) fx.holder.removeFromParent(); else if (fx.mesh && fx.mesh.removeFromParent) fx.mesh.removeFromParent(); } catch (e) {}
    try { if (fx.geo && fx.geo.dispose) fx.geo.dispose(); } catch (e) {}
    try { if (fx.mat && fx.mat.dispose) fx.mat.dispose(); } catch (e) {}
  }
  fxList.length = 0;
}

/* ---------- 마이크로 카메라 쉐이크 (필드 kickX/Z 지터 · 던전 camShake) ---------- */
function _currentHolder() {
  try {
    var mode = (D.app && D.app.mode) || '';
    if (mode === 'field') return { mode: 'field', holder: W.field };
    if (mode === 'dungeon') return { mode: 'dungeon', holder: W.dungeon };
  } catch (e) {}
  return null;
}
function _startShake(api, mag, dur) {
  api._shake = { t: 0, dur: Math.max(0.05, dur || 0.14), mag: mag || 0.24, seed: Math.random() * 10, dirX: null, dirZ: null };
}
function _tickShake(api, dt) {
  var sh = api._shake; if (!sh) return;
  sh.t += dt;
  var cur = _currentHolder();
  if (sh.t >= sh.dur) {
    if (cur && cur.mode === 'field' && cur.holder && sh.dirX != null) { try { cur.holder.kickX = sh.dirX * 0.14; cur.holder.kickZ = sh.dirZ * 0.14; } catch (e) {} }
    api._shake = null; return;
  }
  if (!cur || !cur.holder) return;
  var holder = cur.holder; var decay = 1 - sh.t / sh.dur;
  if (cur.mode === 'field') {
    if (sh.dirX == null) {
      var f = (holder.player && holder.player.facing) || (api.group && api.group.rotation.y) || 0;
      sh.dirX = Math.sin(f); sh.dirZ = Math.cos(f);
    }
    var j = Math.sin((sh.t * 17 + sh.seed) * 6.2831853); /* ≈17Hz — 프레임률에 관계없이 좌우로 보이게 */
    try {
      holder.kick = Math.max(holder.kick || 0, sh.mag);
      holder.kickX = sh.dirX * 0.10 + j * 0.42 * decay;
      holder.kickZ = sh.dirZ * 0.10 - j * 0.28 * decay;
    } catch (e) {}
  } else if (cur.mode === 'dungeon') {
    try { holder.camShake = Math.max(holder.camShake || 0, sh.mag); } catch (e) {}
  }
}

/* ---------- 피격 반동 — 필드·던전 공통으로 '플레이어 HP 감소'를 감지해 뒤로 젖히는 모션 ---------- */
function _pollHurt(api) {
  try {
    var cur = _currentHolder(); if (!cur || !cur.holder) return;
    var P = cur.holder.player; if (!P) return;
    var hp = (P.hp != null) ? +P.hp : null; if (hp == null) return;
    var prev = api._lastHpSeen;
    api._lastHpSeen = hp;
    if (prev != null && hp < prev - 0.5) {
      api._swing = { type: 'hurt', step: 0, dur: 0.30, t: 0, kind: 'melee', variant: 'hurt', motion: null, spin: 0, spinMul: 1, impactAt: 0, impactDone: true, preview: false };
      try { if (api.acts && api.acts.Hit) api.play('Hit', 1.4, true); } catch (e) {}
      api._atkT = Math.max(api._atkT || 0, 0.30);
    }
  } catch (e) {}
}

/* 매 프레임(hero.update 끝)에서 호출 — 피격 반동 → 스윙 포즈 → 임팩트 → 쉐이크 → VFX 갱신 */
/* v151(#66734): 연속기 전진(step-in) — 스윙 진행률 u 에 따라 플레이어를 '앞으로만' 밀어 준다(뒤로 되돌림 0).
   벽·장애물(canWalk)에서 멈추고, 던전은 G.canWalk · 필드는 W.canWalk + pushOutSolid 를 쓴다. */
function _comboStepIn(api, sw, u) {
  if (!(sw.stepDist > 0) || api._previewMode) return 0;
  var endU = sw.impactAt > 0 ? sw.impactAt : 0.5;
  var target = sw.stepDist * _easeOut3(_seg01(u, 0.05, endU));
  var d = target - (sw.stepped || 0);
  if (!(d > 0.0004)) return 0;
  var cur = _currentHolder(); if (!cur || !cur.holder) return 0;
  var p = cur.holder.player; if (!p || typeof p.x !== 'number' || typeof p.z !== 'number') return 0;
  var yaw = (api.group && api.group.rotation && typeof api.group.rotation.y === 'number') ? api.group.rotation.y : (p.facing || 0);
  var dx = Math.sin(yaw) * d, dz = Math.cos(yaw) * d;
  var walk = cur.mode === 'dungeon' ? cur.holder.canWalk : W.canWalk;
  var okx = true, okz = true;
  if (typeof walk === 'function') { okx = !!walk(p.x + dx, p.z, p.y); okz = !!walk(p.x, p.z + dz, p.y); }
  if (okx) p.x += dx;
  if (okz) p.z += dz;
  try { if (cur.mode === 'field' && typeof W.pushOutSolid === 'function') { var po = W.pushOutSolid(p.x, p.z, 0.42, p.y); if (po) { p.x = po[0]; p.z = po[1]; } } } catch (e) {}
  sw.stepped = target;
  return (okx ? Math.abs(dx) : 0) + (okz ? Math.abs(dz) : 0);
}
W._comboStepIn = _comboStepIn;

function _heroMotionTick(api, dt) {
  if (!(dt > 0)) dt = 0;
  if (!api._previewMode) _pollHurt(api);
  /* 서바이벌 등 _layer.upper 를 직접 교체하는 경로: cur 이 Attack* 로 바뀌면 같은 3연타 절차 모션을 발동 */
  try {
    var curName = api.cur;
    if (curName !== api._lastCurSeen) {
      api._lastCurSeen = curName;
      if (/^Attack/.test(curName || '') && _nowMs() - (api._lastSwingAt || 0) > 45 && (!api._swing || api._swing.t >= api._swing.dur * 0.6)) {
        var nStep = _advanceCombo3(api, _nowMs());
        var nDur = 0.34;
        try { var na = api.acts && api.acts[curName]; var nc = na && na.getClip ? na.getClip() : null; if (nc && nc.duration > 0) nDur = Math.max(0.22, Math.min(0.6, nc.duration / 2.0)); } catch (e) {}
        var nwk = api._weaponKey || 'sword';
        _beginSwing(api, { type: 'atk', step: nStep, dur: nDur, kind: _kindForKey(nwk), variant: comboVariant(nwk, nStep), motion: curName, noSpin: /spin/i.test(String(curName || '')), preview: !!api._previewMode });
      }
    }
  } catch (e) {}
  var mr = api._mr;
  /* v142: 적중 스케일 펀치 — impact() 가 _hitPunch/_hitPunchT 를 채우면 모션 루트에 잠깐 부푼 스케일을 더한다 */
  var _pk = 0;
  if ((api._hitPunchT || 0) > 0) {
    api._hitPunchT = Math.max(0, api._hitPunchT - dt);
    _pk = _hitPunchMul(api._hitPunch || 0, api._hitPunchT);
    if (api._hitPunchT <= 0) api._hitPunch = 0;
  }
  if (mr && mr.node) {
    var sw = api._swing;
    if (sw) {
      sw.t += dt;
      var u = sw.dur > 0 ? sw.t / sw.dur : 1;
      if (u >= 1) { _resetMotionRoot(mr); api._mrDirty = false; api._swing = null; }
      else {
        _applyMotionRoot(mr, comboPose(sw, u));
        if (sw.stepDist > 0) _comboStepIn(api, sw, u);
        if (_pk > 1) { var _pm = _pk; mr.node.scale.set(mr.node.scale.x * _pm, mr.node.scale.y * _pm, mr.node.scale.z * _pm); }
        api._mrDirty = true;
        if (sw.impactAt && !sw.impactDone && u >= sw.impactAt) { sw.impactDone = true; _v143FinisherImpact(api, sw); }
      }
    } else if (api._mrDirty || _pk > 1) {
      _resetMotionRoot(mr);
      if (_pk > 1) { mr.node.scale.set(mr.bs * _pk, mr.bs * _pk, mr.bs * _pk); }
      api._mrDirty = false;
    }
  }
  if (!api._previewMode) _tickShake(api, dt);
  _tickHeroFx(api, dt);   /* 캐릭터 미리보기에서도 생성된 VFX 는 수명대로 반드시 정리 */
}

/* ---------- 3타 피니시: 적 넉백 바운스 (필드 야생 몹 — 뒤로 튕기고 스쿼시&스트레치) ---------- */
function _fieldKnockbackBounce(p, reach, isSkill) {
  var pool = (W.wildV93 && W.wildV93.pool) || []; var out = [];
  var r = 2.4 + (reach || 2.6) * 0.45; var fx = W.field && W.field.fx;
  var fdx = Math.sin(p.facing), fdz = Math.cos(p.facing);
  for (var i = 0; i < pool.length; i++) {
    var M = pool[i]; if (!M || !M.active || M.dying || !(M.hp > 0)) continue;
    var dx = M.x - p.x, dz = M.z - p.z, d = Math.hypot(dx, dz);
    if (d > r + (M.boss ? 0.9 : 0.4)) continue;
    if (d > 0.9 && (dx * fdx + dz * fdz) / d < (isSkill ? -0.25 : 0.1)) continue;
    var nx = d > 0.01 ? dx / d : fdx, nz = d > 0.01 ? dz / d : fdz;
    var force = M.boss || M.role === 'boss' ? 0.5 : (isSkill ? 1.6 : 1.2);
    var tx = M.x + nx * force, tz = M.z + nz * force;
    if (typeof W.canWalk === 'function' && !W.canWalk(tx, tz)) { tx = M.x + nx * force * 0.35; tz = M.z + nz * force * 0.35; }
    M.x = tx; M.z = tz;
    try { if (W.pushOutSolid) { var po = W.pushOutSolid(M.x, M.z, 0.4); M.x = po[0]; M.z = po[1]; } } catch (e) {}
    M.sqT = 0.24; M.sqAmt = 0.5;   /* 바운스 스쿼시 — 납작했다가 튀어오름 */
    out.push(M);
    /* v161: 평면 연기 스프라이트(smoke_03) → LowPolyVFX 각진 3D 구름 */
    try { var LPk = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : null; if (LPk && W.field && W.field.scene) { LPk.attach(W.field.scene); LPk.smoke({ x: M.x, y: 0.22, z: M.z }, { count: 3, size: 0.3, power: 0.9, life: 0.55, spread: 0.26 }); } } catch (e) {}
  }
  return out;
}

/* 3타 피니시/스킬 공통 추가 타격감 — 넉백 바운스 · 그라운드 슬램 · 마이크로 쉐이크 · CPL_POP 스티커 */
function _heroFinisherFieldJuice(Fd, h, p, g, hit, skill) {
  var dx = Math.sin(p.facing), dz = Math.cos(p.facing);
  var hx = hit && hit.x != null ? hit.x : p.x + dx * 1.3, hz = hit && hit.z != null ? hit.z : p.z + dz * 1.3;
  try { _fieldKnockbackBounce(p, g ? g.range : 2.6, !!skill); } catch (e) {}
  if (!skill) {
    /* v170(#70417): 기본 공격 3타 피니시 — 그라운드 슬램/큰 파동/별 폭발 없이 가벼운 흔들림 + 작은 불티만 */
    if (h) { try { _startShake(h, 0.10, 0.05); } catch (e) {} }
    try { _lpVfx(Fd.scene, hx, 1.05, hz, g ? g.cls : 'knight', false, true); } catch (e) {}
    return;
  }
  /* MP 스킬 — 레벨 비례 3D 충격파·파편·연기 (44508) */
  var lk = W._vfxLevelScale ? W._vfxLevelScale() : 1;
  try { if (Fd.scene) _heroSak3D(Fd.scene, 'ground_slam', { x: hx, y: 0.85, z: hz, pal: 'impact_amber', size: 4.8 * lk, dir: p.facing, levelK: lk }); } catch (e) {}
  if (h) { try { _startShake(h, 0.34 * Math.max(0.5, lk), 0.18 * Math.max(0.5, lk)); } catch (e) {} }
  try { _lpVfx(Fd.scene, hx, 1.05, hz, g ? g.cls : 'knight', true); } catch (e) {}
}

/* v170(44476): 보행 클립 별칭 폴백 — Running_A 가 없으면 Run→Walking_A→Walk, Walking_A 가 없으면 Walk→Running_A 로 실제 클립을 찾아 재생한다
   (클립이 이름만 다르거나 누락돼 Idle 로 떨어져 '서서 미끄러지는' 문제 원천 차단) */
function _aliasAct(n, acts) {
  if (!acts) return n;
  if (acts[n]) return n;
  if (n === 'Running_A') return acts.Run ? 'Run' : (acts.Walking_A ? 'Walking_A' : (acts.Walk ? 'Walk' : 'Idle'));
  if (n === 'Walking_A') return acts.Walk ? 'Walk' : (acts.Run ? 'Run' : (acts.Running_A ? 'Running_A' : 'Idle'));
  if (n === 'Run') return acts.Running_A ? 'Running_A' : 'Idle';
  if (n === 'Walk') return acts.Walking_A ? 'Walking_A' : 'Idle';
  return n;
}
function nativeRigHero(cls,opt,g,gear){
  const cfg=D.STARTER_RIGS[cls], group=new THREE.Group(), fit=new THREE.Group();
  const model=THREE.SkeletonUtils.clone(g.scene); group.add(fit);fit.add(model);
  const find=(...names)=>names.map(n=>model.getObjectByName(n)).find(Boolean);
  const boneR=find('handslotr','handslot.r'),boneL=find('handslotl','handslot.l');
  const prop=find(cfg.weapon), shieldProp=cfg.offhand?find(cfg.offhand):null;
  if(!prop || !boneR || !boneL || (cfg.offhand&&!shieldProp))return null;
  const kept=new Set([prop,shieldProp].filter(Boolean));
  /* v10.5 (#44707): 무기 해제 = 맨손(prop 숨김), 갑옷 해제 = 헬멧·망토·모자 숨김 + 강철 아틀라스 셀을 린넨 천옷으로 재염색 */
  const weaponOn=gear.weaponOn!==false, armorOn=gear.armorOn!==false, shieldOn=gear.shieldOn!==false;
  /* v69(#50299): 맨손(무기 해제) = 전 클래스 근접 주먹/타격으로 전환 — 궁수·마법사도 활 시위/지팡이 시전 대신 주먹 모션·근접 판정 */
  const unarmed=!weaponOn, atkKind=unarmed?'melee':cfg.kind;
  for(const bone of [boneR,boneL])for(const ch of bone.children)ch.visible=kept.has(ch);
  if(!weaponOn)prop.visible=false;
  if(!shieldOn&&shieldProp)shieldProp.visible=false;
  // Only native meshes in their original author-provided attachment transforms. No scaled duplicate holder.
  const TUNIC_TINT=0xdcc9a4;
  const tint=armorOn?(opt.tint!==undefined?opt.tint:gear.tint):TUNIC_TINT;
  const owned=new Set(),ownedTextures=new Set(),clothMaps=new Map(),ownedGeos=new Set();
  // Keep the original palette for the selected preview rig, never the previous tint.
  const previewCloth = opt.preview && armorOn ? new Map() : null;
  /* v67(#51551·#51567): 갑옷 해제(armorOn=false) 캐주얼 차림 — 부위별 정점 색으로 흰 반팔티(~상단 40% 소매) · 반바지 · 맨팔·맨다리 피부 · 운동화. */
  function paintCasualOutfit(){
    const mk=hex=>new THREE.Color(hex).convertSRGBToLinear();
    const C_SHIRT=mk(0xf9f8f3),C_SHORTS=mk(0x3f74c9),C_SKIN=mk(0xf5bc98),C_SHOE=mk(0xe9ecf1),C_SOLE=mk(0xb8bfcc);
    const partOf=o=>{
      const nm=(o.name||'');
      /* 1차: 메시 자체 이름 (Knight_ArmLeft · Rogue_LegRight · Mage_Body 등). 2차: 같은 리그의 부모 노드만 (뼈 이름 upperarml·lowerarmr 오탐 방지) */
      const pick=n=>/Arm/i.test(n)?'arm':/Leg/i.test(n)?'leg':/(Body|Torso)/i.test(n)?'body':null;
      const own=pick(nm);if(own)return own;
      let cur=o.parent,d=0;while(cur&&cur!==model&&d++<4){const cn=cur.name||'';if(/^(Knight|Rogue|Mage)[_ ]/i.test(cn)){const pk=pick(cn);if(pk)return pk;}cur=cur.parent;}
      return null;
    };
    model.traverse(o=>{
      if(!(o.isMesh||o.isSkinnedMesh)||!o.geometry||!o.geometry.attributes||!o.geometry.attributes.position)return;
      const part=partOf(o);if(!part)return;
      let cur=o,hidden=false;while(cur&&cur!==model){if(cur.visible===false){hidden=true;break;}cur=cur.parent;}
      if(hidden)return;
      const g=o.geometry.clone();ownedGeos.add(g);o.geometry=g;
      const pa=g.attributes.position,n=pa.count;let ymin=Infinity,ymax=-Infinity;
      for(let i=0;i<n;i++){const y=pa.getY(i);if(y<ymin)ymin=y;if(y>ymax)ymax=y;}
      const span=Math.max(1e-4,ymax-ymin);const col=new Float32Array(n*3);
      for(let i=0;i<n;i++){
        const f=(pa.getY(i)-ymin)/span;let c;
        if(part==='arm')c=f>0.60?C_SHIRT:C_SKIN;                                  /* 반팔 소매 40% + 맨팔 피부 */
        else if(part==='leg')c=f>0.46?C_SHORTS:(f>0.17?C_SKIN:(f>0.085?C_SHOE:C_SOLE)); /* 반바지 · 맨다리 · 운동화 */
        else c=f>0.30?C_SHIRT:C_SHORTS;                                           /* 흰 반팔티 ↔ 반바지 허리선 */
        col[i*3]=c.r;col[i*3+1]=c.g;col[i*3+2]=c.b;
      }
      g.setAttribute('color',new THREE.BufferAttribute(col,3));
      const mats=Array.isArray(o.material)?o.material:[o.material];
      mats.forEach(m=>{if(!m)return;m.vertexColors=true;m.map=null;m.color.setRGB(1,1,1);m.roughness=0.9;m.metalness=0.0;if(m.emissive){m.emissive.setHex(0);m.emissiveIntensity=0;}m.needsUpdate=true;});
    });
  }
  /* v68(#52501): 갑옷 해제 = 갑옷 3D 요철(어깨 견갑·흉갑·허리띠 버클)이 그대로 보이던 문제 —
     갑옷 몸통(메시 Body·ArmLeft/Right·LegLeft/Right)을 숨기고, 매끈하게 조형한 캐주얼 몸통 프록시를 뼈에 붙인다.
     흰 반팔티(둥근 캡슐 몸통 + 반팔 소매) · 파란 반바지(골반 + 허벅지 커프) · 맨살 팔·다리 · 흰 운동화.
     부위별로 chest/hips/upperarm/lowerarm/hand/upperleg/lowerleg/foot 뼈에 attach() 해서 모션을 그대로 따라간다. */
  function buildCasualProxy(){
    if(!THREE.CapsuleGeometry) return false;
    /* 1) 갑옷 몸통 메시 전부 숨김 (머리는 유지 → 얼굴·머리카락은 원본) */
    let bodyHidden=0;
    model.traverse(o=>{
      if(!(o.isMesh||o.isSkinnedMesh)||!o.geometry) return;
      const nm=(o.name||'');
      if(/_(Body|ArmLeft|ArmRight|LegLeft|LegRight)$/.test(nm)){ o.visible=false; bodyHidden++; }
    });
    if(!bodyHidden) return false;
    model.updateMatrixWorld(true);
    const invModel=new THREE.Matrix4().copy(model.matrixWorld).invert();
    const bonePos=n=>{ const b=model.getObjectByName(n); if(!b) return null; const p=new THREE.Vector3(); b.getWorldPosition(p); return p.applyMatrix4(invModel); };
    const bp={
      hips:bonePos('hips'), spine:bonePos('spine'), chest:bonePos('chest'),
      uaL:bonePos('upperarml'), laL:bonePos('lowerarml'), wrL:bonePos('wristl'), haL:bonePos('handl'), hsL:bonePos('handslotl'),
      uaR:bonePos('upperarmr'), laR:bonePos('lowerarmr'), wrR:bonePos('wristr'), haR:bonePos('handr'), hsR:bonePos('handslotr'),
      ulL:bonePos('upperlegl'), llL:bonePos('lowerlegl'), ftL:bonePos('footl'), toL:bonePos('toesl'),
      ulR:bonePos('upperlegr'), llR:bonePos('lowerlegr'), ftR:bonePos('footr'), toR:bonePos('toesr')
    };
    if(!bp.hips||!bp.chest||!bp.uaL||!bp.laL||!bp.uaR||!bp.laR||!bp.ulL||!bp.llL||!bp.ftL||!bp.ulR||!bp.llR||!bp.ftR) return false;
    const mkMat=(hex,r)=>{ const m=new THREE.MeshStandardMaterial({ color:hex, roughness:r, metalness:0.02, envMapIntensity:0.45 }); owned.add(m); return m; };
    const M={ shirt:mkMat(0xf7f6f1,0.90), shorts:mkMat(0x3d72c7,0.86), skin:mkMat(0xf3b990,0.82), shoe:mkMat(0xf2f4f7,0.72), sole:mkMat(0xc3c9d4,0.82) };
    const proxyRoot=new THREE.Group(); proxyRoot.name='CasualProxy'; proxyRoot.userData.casualProxy=true;
    const add=(o,mat)=>{ if(mat&&o.material!==mat) o.material=mat; o.userData.casualProxy=true; o.castShadow=true; o.receiveShadow=true; o.frustumCulled=false; proxyRoot.add(o); if(o.geometry&&ownedGeos) ownedGeos.add(o.geometry); return o; };
    const UP=new THREE.Vector3(0,1,0);
    const attachList=[];
    const put=(o,boneName)=>{ attachList.push([boneName,o]); return o; };
    /* 관절 a→b 를 잇는 매끈한 둥근 캡슐 (모델 좌표 기준 · extend 만큼 양끝 연장) */
    function capsuleBetween(a,b,radius,extend,mat){
      const d=new THREE.Vector3().subVectors(b,a); const len=d.length(); const dir=d.clone().normalize();
      const total=Math.max(2*radius+0.004,len+(extend||0)); const midLen=Math.max(0.004,total-2*radius);
      const m=new THREE.Mesh(new THREE.CapsuleGeometry(radius,midLen,8,18),mat);
      m.position.addVectors(a,b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP,dir);
      return add(m);
    }
    const shY=(bp.uaL.y+bp.uaR.y)*0.5, hipY=bp.hips.y, cx=bp.hips.x;
    /* 2) 흰 반팔티 몸통 — 매끈한 둥근 캡슐(어깨선 ~ 허리선). 가슴뼈(chest)에 부착 */
    const torsoTop=shY+0.13, torsoBot=hipY+0.11, torsoH=Math.max(0.4,torsoTop-torsoBot), torsoR=0.265;
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(torsoR,Math.max(0.02,torsoH-2*torsoR),10,26),M.shirt);
    torso.scale.set(1.0,1.0,0.78); torso.position.set(cx,(torsoTop+torsoBot)*0.5,bp.hips.z||0);
    add(torso); put(torso,'chest');
    /* 3) 파란 반바지 골반 — 매끈한 타원체. 엉덩이뼈(hips)에 부착 */
    const pelvis=new THREE.Mesh(new THREE.SphereGeometry(0.17,24,16),M.shorts);
    pelvis.scale.set(1.64,0.88,1.12); pelvis.position.set(cx,hipY+0.152,bp.hips.z||0);
    add(pelvis); put(pelvis,'hips');
    /* 4) 좌·우 팔·다리 */
    for(const side of [1,-1]){
      const L=side>0;
      const ua=L?bp.uaL:bp.uaR, la=L?bp.laL:bp.laR, wr=L?bp.wrL:bp.wrR, ha=L?bp.haL:bp.haR, hs=L?bp.hsL:bp.hsR;
      const ul=L?bp.ulL:bp.ulR, ll=L?bp.llL:bp.llR, ft=L?bp.ftL:bp.ftR, to=L?bp.toL:bp.toR;
      const sfx=L?'l':'r';
      /* 맨살 위팔 (어깨→팔꿈치) · upperarm 뼈 */
      const upperArm=capsuleBetween(ua,la,0.078,0.10,M.skin); put(upperArm,'upperarm'+sfx);
      /* 흰 반팔 소매 — 위팔 위쪽 ~58% 덮는 둥근 캡슐 · upperarm 뼈 */
      if(la){
        const ad=new THREE.Vector3().subVectors(la,ua); const aDir=ad.clone().normalize();
        const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(0.104,0.040,8,18),M.shirt);
        sleeve.position.copy(ua).addScaledVector(aDir,0.050); sleeve.quaternion.setFromUnitVectors(UP,aDir);
        add(sleeve); put(sleeve,'upperarm'+sfx);
      }
      /* 맨살 아래팔 (팔꿈치→손목) · lowerarm 뼈 */
      if(wr){ const fore=capsuleBetween(la,wr,0.070,0.10,M.skin); put(fore,'lowerarm'+sfx); }
      /* 맨손 — 손뼈·무기 그립 사이 둥근 손 · hand 뼈 (무기는 handslot 자식으로 그대로 보임) */
      if(ha&&hs){
        const hand=new THREE.Mesh(new THREE.SphereGeometry(0.078,16,12),M.skin);
        hand.scale.set(1.0,1.12,1.05); hand.position.addVectors(ha,hs).multiplyScalar(0.5);
        add(hand); put(hand,'hand'+sfx);
      }
      /* 맨살 허벅지 (고관절→무릎) · upperleg 뼈 */
      const thigh=capsuleBetween(ul,ll,0.090,0.10,M.skin); put(thigh,'upperleg'+sfx);
      /* 파란 반바지 허벅지 커프 — 고관절에서 허벅지 ~57%까지 · upperleg 뼈 */
      if(ll){
        const ld=new THREE.Vector3().subVectors(ll,ul); const lDir=ld.clone().normalize();
        const cuff=new THREE.Mesh(new THREE.CapsuleGeometry(0.118,0.030,8,18),M.shorts);
        cuff.position.copy(ul).addScaledVector(lDir,0.020); cuff.quaternion.setFromUnitVectors(UP,lDir);
        add(cuff); put(cuff,'upperleg'+sfx);
      }
      /* 맨살 종아리 (무릎→발목) · lowerleg 뼈 */
      if(ft){ const calf=capsuleBetween(ll,ft,0.080,0.10,M.skin); put(calf,'lowerleg'+sfx); }
      /* 흰 운동화 + 옅은 회색 밑창 — 발끝 방향으로 살짝 벌어진 매끈한 타원체 · foot 뼈 */
      if(ft&&to){
        const fd=new THREE.Vector3().subVectors(to,ft); fd.y=0; const yaw=Math.atan2(fd.x,fd.z);
        const fwd=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));
        const shoe=new THREE.Mesh(new THREE.SphereGeometry(0.10,20,14),M.shoe);
        shoe.scale.set(1.14,0.78,1.95); shoe.position.copy(ft).addScaledVector(fwd,0.058); shoe.position.y=0.078;
        shoe.quaternion.setFromAxisAngle(UP,yaw); add(shoe); put(shoe,'foot'+sfx);
        const sole=new THREE.Mesh(new THREE.SphereGeometry(0.10,20,10),M.sole);
        sole.scale.set(1.20,0.26,2.02); sole.position.copy(shoe.position); sole.position.y=0.038;
        sole.quaternion.copy(shoe.quaternion); add(sole); put(sole,'foot'+sfx);
      }
    }
    model.add(proxyRoot); model.updateMatrixWorld(true);
    let attached=0;
    for(const [bn,o] of attachList){ const b=model.getObjectByName(bn); if(b){ b.attach(o); attached++; } }
    /* 프록시 루트 정리(자식은 뼈로 이동) */
    try{ model.remove(proxyRoot); }catch(e){}
    return attached>=10;
  }
  function tintCloth(material, hex){
    if(hex == null) return;
    const source = material.map;
    if(source){
      if(!clothMaps.has(source)){
        const tex = starterClothTexture(cls, source, hex, !armorOn);
        clothMaps.set(source, tex);
        if(tex) ownedTextures.add(tex);
      }
      const tex = clothMaps.get(source);
      if(tex) material.map = tex;
      else material.color.lerp(new THREE.Color(hex), .55);
    }else material.color.lerp(new THREE.Color(hex), .65);
  }
  function setPreviewTint(hex){
    for(const tex of ownedTextures) tex.dispose();
    ownedTextures.clear();
    clothMaps.clear();
    for(const [material, original] of previewCloth){
      material.map = original.map;
      material.color.copy(original.color);
      tintCloth(material, hex);
    }
  }
  model.traverse(o=>{if(!o.isMesh&&!o.isSkinnedMesh)return;
    o.frustumCulled=false;o.castShadow=true;o.receiveShadow=true;
    const copy=m=>{let c=m.clone();if(c.map&&W._aniso)c.map=W._aniso(c.map,4);if(c.envMapIntensity!=null)c.envMapIntensity=0.45;if(W.toonifyMat)c=W.toonifyMat(c);owned.add(c);
      if(c.color && kept.has(o)){
        c.color.lerp(new THREE.Color(gear.equipStyle==='C'?0xd4aa58:gear.equipStyle==='B'?0xb3c5c9:0x967b5c),gear.equipStyle==='C'?.30:.24);
        if(c.emissive){c.emissive.setHex(0x000000);c.emissiveIntensity=0;}
        c.roughness=.83;c.metalness=.03;
      }else if(c.color){
        if(previewCloth) previewCloth.set(c, {map:c.map, color:c.color.clone()});
        if(armorOn) tintCloth(c, tint);
      }
      return c;};
    if(o.material)o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material);
  });
  if(!armorOn){
    const hideParts=D.STARTER_ARMOR_OFF_HIDE[cls]||[];
    model.traverse(o=>{if(o.name&&hideParts.includes(o.name))o.visible=false;});
    /* v68(#52501): 갑옷 요철 제거 — 갑옷 몸통 숨김 + 매끈한 민무늬 반팔티·반바지 프록시 부착 (실패 시에만 기존 재염색 폴백) */
    let proxyOk=false; try{ proxyOk=buildCasualProxy(); }catch(e){ proxyOk=false; }
    if(!proxyOk){ try{ paintCasualOutfit(); }catch(e){} }
    model.traverse(o=>{if((o.isMesh||o.isSkinnedMesh)&&o.material&&!(o.userData&&o.userData.casualProxy)){(Array.isArray(o.material)?o.material:[o.material]).forEach(mm=>{if(mm){mm.roughness=Math.max(.88,mm.roughness||.88);mm.metalness=.02;if(mm.emissive){mm.emissive.setHex(0x000000);mm.emissiveIntensity=0;}}});}});
  }
  const byName=Object.fromEntries((g.animations||[]).map(a=>[a.name,a]));
  if(!byName.Idle)return null;
  const mixer=new THREE.AnimationMixer(model);
  const idle=mixer.clipAction(byName.Idle);idle.play();mixer.update(.10);model.updateMatrixWorld(true);
  // Fit solely on body meshes in the model's own idle pose, not the collection of unused equipment.
  const bounds=new THREE.Box3(),v=new THREE.Vector3();
  const body=[];model.traverse(o=>{
    if(!(o.isMesh||o.isSkinnedMesh)||!o.geometry?.attributes?.position)return;
    let cur=o;while(cur&&cur!==model){if(cur===boneR||cur===boneL||!cur.visible)return;cur=cur.parent;}
    body.push(o);const pa=o.geometry.attributes.position;
    for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i);if(o.isSkinnedMesh&&o.boneTransform)o.boneTransform(i,v);else if(o.isSkinnedMesh&&o.applyBoneTransform)o.applyBoneTransform(i,v);v.applyMatrix4(o.matrixWorld);bounds.expandByPoint(v);}
  });
  const height=(opt.height||1.42),rawH=bounds.max.y-bounds.min.y;
  if(!body.length||!Number.isFinite(rawH)||rawH<.1)return null;
  // The parent transform is independent of the animated root; feet planted, proportions preserved.
  fit.scale.setScalar(height/rawH);fit.position.y=-bounds.min.y*(height/rawH);
  const _fitBaseS = height/rawH; /* v114: 모션 루트 스쿼시&스트레치와 무관한 기준 스케일(검수용) */
  const upper=find('upperarmr','upperarm.r'),lower=find('lowerarmr','lowerarm.r'),hand=find('handr','hand.r');
  const forward=new THREE.Vector3(0,0,1),up=new THREE.Vector3(0,1,0);
  if(atkKind!=='melee'){
    if(!upper||!lower||!hand)return null;
    // Author ranged poses directly on this rig. No melee/Throw/borrowed Spellcast fallback.
    const nodes=[];model.traverse(o=>{if(o.isBone)nodes.push(o);});
    const original=new Map(nodes.map(o=>[o,{p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone()}]));
    function localWorldQ(o,q){return o.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q);}
    function aimSegment(o,dir){model.updateMatrixWorld(true);const q=o.getWorldQuaternion(new THREE.Quaternion());const axis=up.clone().applyQuaternion(q);const delta=new THREE.Quaternion().setFromUnitVectors(axis,dir.clone().normalize());o.quaternion.copy(localWorldQ(o,delta.multiply(q)));}
    aimSegment(upper,new THREE.Vector3(-.22,-.20,.95));
    aimSegment(lower,new THREE.Vector3(.05,.36,.93));
    model.updateMatrixWorld(true);
    const pq=prop.getWorldQuaternion(new THREE.Quaternion()),hq=hand.getWorldQuaternion(new THREE.Quaternion());
    let target;
    if(atkKind==='bolt'){target=new THREE.Quaternion();} // native crossbow mesh barrel local +Z; keep it level
    else {target=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI/2);}
    hand.quaternion.copy(localWorldQ(hand,target.multiply(pq.invert()).multiply(hq)));
    model.updateMatrixWorld(true);
    const aimed=new Map(nodes.map(o=>[o,o.quaternion.clone()]));
    const times=[0,.18,.35,cfg.release,.65,.80,1],weights=[0,.26,.87,1,.78,.39,0],tracks=[];
    for(const o of nodes){
      const orig=original.get(o),vals=[];
      for(let i=0;i<weights.length;i++){const q=orig.q.clone().slerp(aimed.get(o),weights[i]);if(i===4&&(o===lower||o===upper))q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),o===lower?-.13:.07));vals.push(q.x,q.y,q.z,q.w);}
      tracks.push(new THREE.QuaternionKeyframeTrack(o.name+'.quaternion',times,vals));
      tracks.push(new THREE.VectorKeyframeTrack(o.name+'.position',[0,1],[...orig.p.toArray(),...orig.p.toArray()]));
      tracks.push(new THREE.VectorKeyframeTrack(o.name+'.scale',[0,1],[...orig.s.toArray(),...orig.s.toArray()]));
      o.position.copy(orig.p);o.quaternion.copy(orig.q);o.scale.copy(orig.s);
    }
    byName[cfg.attack]=new THREE.AnimationClip(cfg.attack,1,tracks);
  }
  const acts={Idle:idle};
  const take=(key,name)=>{if(byName[name])acts[key]=mixer.clipAction(byName[name]);};
  /* v10.8: 내장 30개 KayKit 풀 모션 전부 해제 — 모든 클립을 이름 그대로 acts 에 바인딩 */
  Object.keys(byName).forEach(n=>{ if(!acts[n] && n!=='Idle') acts[n]=mixer.clipAction(byName[n]); });
  take('Running_A','Running_A');take('Walking_A','Walking_A');
  take('Block','Block');take('Blocking','Blocking');take('Dodge','Dodge_Forward');take('Dodge2','Dodge_Backward');take('Cheer','Cheer');take('Hit','Hit_A');take('Jump','Jump_Full_Short');
  take('PickUp','PickUp');take('Use_Item','Use_Item');take('Interact','Interact');take('Throw','Throw');
  take('Spellcast_Shoot','Spellcast_Shoot');take('Spellcast_Raise','Spellcast_Raise');take('Spellcasting','Spellcasting');
  /* v10.8: 3연타 다중 모션 — 1타 → 2타 → 3타 피니셔(1.6×) + 스킬 (절대 같은 동작 반복 금지!) */
  if(atkKind==='melee'){
    /* v10.8.1(?v=39): 3타 피니셔를 2H_Melee_Attack_Spin(root 360° 회전 → 등 돌림)에서 1H_Melee_Attack_Chop(정면 참격)으로 교체 */
    take('Attack','1H_Melee_Attack_Slice_Horizontal');take('Attack2','1H_Melee_Attack_Slice_Diagonal');take('Attack3','1H_Melee_Attack_Chop');
    /* v50(#48830): 기사 정면 4연타 클립 — 1 가로 → 2 대각 → 3 내려찍기 → 4 찌르기 (2H_Melee_Attack_Spin 은 뒤로 도므로 제외) */
    take('Attack4','1H_Melee_Attack_Stab');take('Attack5','1H_Melee_Attack_Chop');take('Skill','1H_Melee_Attack_Chop');
  } else if(atkKind==='magic'){
    take('Attack','Spellcast_Shoot');take('Attack2','Spellcast_Raise');take('Attack3','Spellcasting');take('Skill','Throw');
  } else {
    take('Attack',cfg.attack);take('Attack2',cfg.attack);take('Attack3',cfg.attack);take('Skill',cfg.attack);
  }
  /* v65(#52151): 맨손(무기 해제)이면 근접 클래스도 검 휘두르기 대신 주먹/찌르기 모션 */
  if(atkKind==='melee' && unarmed){ take('Attack','1H_Melee_Attack_Stab'); take('Attack2','1H_Melee_Attack_Chop'); take('Attack3','1H_Melee_Attack_Stab'); take('Attack4','1H_Melee_Attack_Chop'); take('Attack5','1H_Melee_Attack_Stab'); take('Skill','1H_Melee_Attack_Chop'); }
  take('Attack1', (acts.Attack&&acts.Attack.getClip().name)||cfg.attack);
  acts.Spell=acts.Attack;acts.Walk=acts.Walking_A;acts.Run=acts.Running_A;
  if(!acts.Attack)return null;
  // Native combat VFX: charge -> release -> flight -> preview termination.
  // Field damage remains owned by the combat system, not the cosmetic projectile.
  const shots=[],effects=[];let shotEvent=null,charge=null,disposed=false,bladeTrail=null;
  /* v44 최적화: facing/tickBladeTrail 프레임당 THREE 임시객체(Quaternion·Vector3) 할당 제거용 스크래치 */
  const _fQ1=new THREE.Quaternion(),_fQ2=new THREE.Quaternion(),_btA=new THREE.Vector3(),_btB=new THREE.Vector3(),_btF=new THREE.Vector3();
  const magic=atkKind==='magic',fxColor=magic?0x9862ff:0xffd283,fxLight=magic?0xe5ceff:0xfff1b6;
  const mat=(color,opacity=1,add=false)=>new THREE.MeshBasicMaterial({color,transparent:opacity<1||add,opacity,depthWrite:!add,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,toneMapped:false,side:THREE.DoubleSide});
  function mesh(parent,geometry,color,opacity=1,add=false){const o=new THREE.Mesh(geometry,mat(color,opacity,add));parent.add(o);return o;}
  function destroy(obj){obj.removeFromParent();obj.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});}
  function tipPosition(){group.updateMatrixWorld(true);const tip=new THREE.Vector3(0,magic?.64:0,atkKind==='bolt'?.82:0);prop.localToWorld(tip);return group.parent.worldToLocal(tip);}
  function facing(){return forward.clone().applyQuaternion(group.getWorldQuaternion(_fQ1)).applyQuaternion(group.parent.getWorldQuaternion(_fQ2).invert()).normalize();}
  function makeCharge(){
    if(!group.parent||!magic)return;
    charge=new THREE.Group();group.parent.add(charge);
    mesh(charge,new THREE.IcosahedronGeometry(.065,1),0xffeaff);
    const r=mesh(charge,new THREE.TorusGeometry(.14,.009,5,28),fxColor,.78,true);r.rotation.y=.7;
    const r2=mesh(charge,new THREE.TorusGeometry(.18,.006,5,28),fxLight,.65,true);r2.rotation.x=1.1;
    for(let i=0;i<6;i++){const p=mesh(charge,new THREE.OctahedronGeometry(.023),fxLight,.9,true);const a=i*Math.PI/3;p.position.set(Math.cos(a)*.18,Math.sin(a)*.18,Math.sin(a*2)*.08);}
    charge.scale.setScalar(.1);
  }
  function burst(pos,dir,kind){
    if(!group.parent)return;
    const root=new THREE.Group();root.position.copy(pos);root.quaternion.setFromUnitVectors(forward,dir);group.parent.add(root);
    const isMagic=kind==='magic',isRelease=kind==='release',color=isMagic||magic?fxColor:0xffffb0;
    const particles=[];const n=Math.max(2,Math.round((isRelease?6:isMagic?12:8)*(W.particleScale!=null?W.particleScale:1)));
    const ring=mesh(root,new THREE.TorusGeometry(isRelease?.08:.12,.012,6,32),color,.84,true);
    mesh(root,new THREE.IcosahedronGeometry(isRelease?.05:.095,1),0xfff6ff,.95,true);
    for(let i=0;i<n;i++){
      const a=i*2.39996,z=Math.sin(i*2.17)*.5;
      const p=mesh(root,new THREE.OctahedronGeometry((i%3===0?.025:.015)),i%2?color:0xfffaff,.9,true);
      p.scale.z=2.4;particles.push({p,v:new THREE.Vector3(Math.cos(a),Math.sin(a),z).multiplyScalar((isRelease?.48:1.05)+(i%3)*.15)});
    }
    effects.push({root,particles,ring,t:0,d:isRelease?.19:isMagic?.38:.26});
  }
  // Track the real sword blade, never an unrelated ring orbiting the character.
  // Samples are stored in the parent/world frame so moving or turning cannot drag the old trail.
  function beginBladeTrail(step){
    if(atkKind!=='melee'||!group.parent||!prop.geometry||!prop.visible)return;
    if(bladeTrail){destroy(bladeTrail.mesh);bladeTrail=null;}
    /* v114: 3연타 단계별 검광 궤적 — 1타 가로=하늘색 · 2타 올려=호박색 · 3타 강타=진홍금색(더 두껍고 길게) */
    const _st=step||1;
    prop.geometry.computeBoundingBox();const bb=prop.geometry.boundingBox;
    const y0=bb.min.y+(bb.max.y-bb.min.y)*(_st===3?.34:_st===2?.46:.57),y1=bb.max.y;
    const geo=new THREE.BufferGeometry(),max=_st===3?36:30;
    geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(max*6),3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(max*6),3).setUsage(THREE.DynamicDrawUsage));
    const index=[];for(let i=0;i<max-1;i++){const a=2*i;index.push(a,a+1,a+2,a+1,a+3,a+2);}
    geo.setIndex(index);geo.setDrawRange(0,0);
    const material=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.92,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false});
    const ribbon=new THREE.Mesh(geo,material);ribbon.name='CPL_SwordBladeTrail';ribbon.frustumCulled=false;group.parent.add(ribbon);
    const _cols=_st===3?{a:[1,.2,.16],b:[1,.86,.38]}:_st===2?{a:[1,.52,.12],b:[1,.95,.62]}:{a:[.25,.55,1],b:[.84,.95,1]};
    bladeTrail={mesh:ribbon,max,y0,y1,points:[],elapsed:0,lastSample:-1,until:0,life:_st===3?.24:.16,colA:_cols.a,colB:_cols.b,step:_st};
  }
  function tickBladeTrail(dt){
    if(!bladeTrail)return;const tr=bladeTrail;tr.elapsed+=dt;const now=tr.elapsed;
    const phase=thisAttackDuration>0?now/thisAttackDuration:1;
    const _life=tr.life||.16;
    tr.points=tr.points.filter(p=>now-p.t<=_life);
    if(phase>=.21&&phase<=.72&&now-tr.lastSample>=.012&&group.parent){
      group.updateMatrixWorld(true);
      /* v44 최적화: 매 샘플 new Vector3×2 + facing()×3 + clone → 스크래치 재사용 + 숫자 평면객체 (THREE 할당 0) */
      const a=group.parent.worldToLocal(prop.localToWorld(_btA.set(0,tr.y0,0)));
      const b=group.parent.worldToLocal(prop.localToWorld(_btB.set(0,tr.y1,0)));
      const front=_btF.copy(forward).applyQuaternion(group.getWorldQuaternion(_fQ1)).applyQuaternion(group.parent.getWorldQuaternion(_fQ2).invert()).normalize(),center=group.position;
      const d=(b.x-center.x)*front.x+(b.y-center.y)*front.y+(b.z-center.z)*front.z;
      // Suppress the wind-up/recovery behind the back; show the actual front swing only.
      if(d>=-.035){tr.points.push({a:{x:a.x,y:a.y,z:a.z},b:{x:b.x,y:b.y,z:b.z},t:now});tr.lastSample=now;tr.until=now+_life;}
      else if(tr.points.length){tr.points=[];}
    }
    while(tr.points.length>tr.max)tr.points.shift();
    const g=tr.mesh.geometry,p=g.attributes.position,c=g.attributes.color;
    const _ca=tr.colA||[.7,.32,.07],_cb=tr.colB||[1,.88,.53];
    for(let i=0;i<tr.points.length;i++){
      const x=tr.points[i],alpha=Math.max(0,1-(now-x.t)/_life);
      p.setXYZ(i*2,x.a.x,x.a.y,x.a.z);p.setXYZ(i*2+1,x.b.x,x.b.y,x.b.z);
      c.setXYZ(i*2,_ca[0]*alpha,_ca[1]*alpha,_ca[2]*alpha);c.setXYZ(i*2+1,_cb[0]*alpha,_cb[1]*alpha,_cb[2]*alpha);
    }
    p.needsUpdate=true;c.needsUpdate=true;g.setDrawRange(0,Math.max(0,(tr.points.length-1)*6));
    if(phase>.72&&!tr.points.length){destroy(tr.mesh);bladeTrail=null;}
  }
  let thisAttackDuration=0;
  function launch(event){
    if(!group.parent)return;
    if(event.onRelease)event.onRelease();
    if(!prop.visible)return; /* v10.5: 무기 해제(맨손) — 투사체/유성 비주얼 없이 타격 판정만 */
    if(event.meteor){
      if(charge){destroy(charge);charge=null;}
      const scene=group.parent,dir=facing(),origin=group.position;
      for(let i=0;i<3;i++){
        const target=new THREE.Vector3(origin.x+dir.x*(2.2+i*2),.15,origin.z+dir.z*(2.2+i*2));
        const shot=new THREE.Group();mesh(shot,new THREE.IcosahedronGeometry(.30,1),0x9b72e9,1,true);
        mesh(shot,new THREE.IcosahedronGeometry(.43,1),0xd7b2ff,.48,true);
        const tail=mesh(shot,new THREE.ConeGeometry(.19,.95,8),0xa46cff,.65,true);tail.position.y=.54;
        shot.position.copy(target).add(new THREE.Vector3(0,3+i*1.65,0));scene.add(shot);
        shots.push({shot,dir:new THREE.Vector3(0,-1,0),speed:9,life:(3+i*1.65)/9,t:0,land:target,onLand:event.onLand});
        if(D.V143VFX&&W.field?.scene)D.V143VFX.marker(W.field.scene,target.x,target.z,{color:0xc69bff,r:1.25,life:(3+i*1.65)/9});
      }return;
    }
    const angles=event.volley?[-.32,-.16,0,.16,.32]:[0];
    for(const a of angles)spawnProjectile(event,a);
  }
  function spawnProjectile(event,angle){
    if(!group.parent)return;
    if(opt.preview){try{const a=window.GameAudio;if(magic)a?.spell?.();else a?.whoosh?.(atkKind==='bolt'?1:0);}catch(e){}}
    const scene=group.parent,dir=facing().applyAxisAngle(up,angle);
    if(charge){destroy(charge);charge=null;}
    if(atkKind==='melee')return;
    const tip=tipPosition(),shot=new THREE.Group();
    if(!magic){
      const shaft=mesh(shot,new THREE.CylinderGeometry(.014,.014,.34,7),0xb89360);shaft.rotation.x=Math.PI/2;
      const point=mesh(shot,new THREE.ConeGeometry(.036,.11,6),0xe4eced);point.rotation.x=Math.PI/2;point.position.z=.21;
      for(let k=0;k<3;k++){const f=mesh(shot,new THREE.BoxGeometry(.075,.008,.12),0xf4e2c0);f.rotation.z=k*Math.PI/3;f.position.z=-.14;}
      const tracer=mesh(shot,new THREE.ConeGeometry(.035,.5,8),0xffe5a0,.58,true);tracer.rotation.x=-Math.PI/2;tracer.position.z=-.36;
      const trace2=mesh(shot,new THREE.ConeGeometry(.014,.72,6),0xfff4d4,.78,true);trace2.rotation.x=-Math.PI/2;trace2.position.z=-.47;
    }else{
      mesh(shot,new THREE.IcosahedronGeometry(.085,2),0xffe7ff);
      mesh(shot,new THREE.SphereGeometry(.13,16,12),0xbc8bff,.47,true);
      mesh(shot,new THREE.SphereGeometry(.20,18,12),0x704eff,.15,true);
      const ring=mesh(shot,new THREE.TorusGeometry(.145,.013,6,32),0xd2aaff,.86,true);ring.rotation.y=.58;
      const ring2=mesh(shot,new THREE.TorusGeometry(.175,.008,6,32),0x8e76ff,.7,true);ring2.rotation.x=1.03;
      for(let i=0;i<7;i++){
        const tail=mesh(shot,new THREE.IcosahedronGeometry(.085*(1-i*.095),1),i%2?0xab83ff:0x7357ee,.62*(1-i*.115),true);
        tail.position.set(Math.cos(i*2.4)*.035,Math.sin(i*2.4)*.035,-.13-i*.085);
      }
      shot.userData.rings=[ring,ring2];
    }
    shot.position.copy(tip);shot.quaternion.setFromUnitVectors(forward,dir);scene.add(shot);
    burst(tip,dir,'release');
    const speed=opt.preview?(magic?3.9:6.2):magic?10:16;
    shots.push({shot,dir,speed,life:opt.preview?1.45/speed:Math.min(1,D.HERO_CLASSES[cls].range/speed),t:0,onStep:event.onStep});
  }
  function clearShot(x){destroy(x.shot);}
  function tickEffects(dt){
    for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.t+=dt;const u=Math.min(1,e.t/e.d);
      e.ring.scale.setScalar(e.slash?1+u*.23:1+u*3.4);
      for(const {p,v} of e.particles){p.position.addScaledVector(v,dt);p.rotation.z+=dt*4;p.scale.multiplyScalar(Math.max(.7,1-dt*2));}
      e.root.traverse(o=>{if(o.isMesh){if(o.userData.baseAlpha===undefined)o.userData.baseAlpha=o.material.opacity;o.material.opacity=o.userData.baseAlpha*(1-u);}});
      if(u>=1){destroy(e.root);effects.splice(i,1);}
    }
  }
  if(W.addContactShadow)W.addContactShadow({group,height},.45,.5);
  const api={cls,group,model,mixer,acts,cur:'Idle',animSrc:'native:'+cfg.attack,height,prop,shieldProp,boneR,boneL,clipCount:Object.keys(byName).length,kind:atkKind,gearLv:gear.gearLv,nativeRig:true,fit,weaponOn,armorOn,unarmed,
    play(n,ts=1,once=false){if(this._layer&&this._layer.on)this._layer.off();const _n=_aliasAct(n,acts);const a=acts[_n]||acts.Idle,p=acts[this.cur];if(p===a&&this.cur===_n&&!once){a.timeScale=ts;return;}
      if(p&&p!==a)p.fadeOut(.06);a.reset();a.enabled=true;a.setEffectiveWeight(1);a.setEffectiveTimeScale(ts);a.setLoop(once?THREE.LoopOnce:THREE.LoopRepeat,once?1:Infinity);a.clampWhenFinished=once;a.fadeIn(.06).play();this.cur=_n;},
    attack(o={}){const dur=Math.max(atkKind==='melee'?.30:.40,o.dur||D.HERO_CLASSES[cls].cd);const _rel=unarmed?.40:cfg.release;
      /* v114: 3연타 콤보 사이클 — 1타 가로베기 → 2타 올려베기/찌르기 → 3타 회전/점프 강타 (로컬 3사이클 + GLB 보유 클립 자동 매핑) */
      const _wk=atkKind==='melee'?(unarmed?'fist':'sword'):(atkKind==='magic'?'staff':'bow');
      this._weaponKey=_wk;
      let motion='Attack', _step=0; const _isSkill=!!o.skill;
      if(o.skill && o.shield && acts.Block){ motion='Block'; _step=3; }
      else if(_isSkill){ motion=acts.Skill?'Skill':'Attack'; _step=3; }
      else { _step=_advanceCombo3(this,_nowMs()); motion=pickComboMotion(_wk,_step,acts); }
      const act=acts[motion]||acts.Attack;
      const _ts=Math.max(1.1,Math.min(3.8,(act.getClip().duration||0.8)/dur));
      /* v52: 달리며 공격 — 이동 중이면 하체 Running + 상체 Attack 레이어 동시 재생 (발이 멈추지 않는다) */
      const _spd=_curPlayerSpeed(); let _lay=false;
      this._inAttack=true;
      try{ _lay=(!opt.preview)&&_spd>0.8&&(!o.shield)&&this._layer&&this._layer.enter(motion,_ts,_spd); }catch(e){ _lay=false; } finally { this._inAttack=false; }
      if(_lay){this.cur=motion;}else{this.play(motion,_ts,true);}
      this._lastCurSeen=this.cur;
      this._atkT=dur;thisAttackDuration=dur;this._motion=motion;this._atkName=motion;this._comboStep=_isSkill?0:_step;
      if(atkKind==='melee'&&!o.shield)beginBladeTrail(_isSkill?3:_step);
      if(charge){destroy(charge);charge=null;}shotEvent={...o,left:dur*_rel,initial:dur*_rel,fired:false};if(magic)makeCharge();
      _beginSwing(this,{type:_isSkill?'skill':'atk',step:_step,dur:dur,kind:atkKind,variant:_isSkill?'slash':comboVariant(_wk,_step),motion:motion,noSpin:/spin/i.test(String(motion||'')),preview:!!opt.preview});
      return {duration:dur,release:dur*_rel,motion:motion,layered:!!_lay,combo3:_isSkill?0:_step};}, 
    block(){if(charge){destroy(charge);charge=null;}shotEvent=null;this.play('Block',1.5,true);this._atkT=.4;},
    dash(){if(charge){destroy(charge);charge=null;}shotEvent=null;this.play('Dodge',1.6,true);this._atkT=.32;_beginSwing(this,{type:'dash',variant:'fwd',dur:.30,kind:'melee',preview:!!opt.preview});},
    dodgeBack(){if(charge){destroy(charge);charge=null;}shotEvent=null;this.play('Dodge2',1.6,true);this._atkT=.32;_beginSwing(this,{type:'dash',variant:'back',dur:.30,kind:'melee',preview:!!opt.preview});},
    pickUp(){this.play('PickUp',1.4,true);this._atkT=.55;},
    useItem(){this.play('Use_Item',1.4,true);this._atkT=.55;},
    interact(){this.play('Interact',1.3,true);this._atkT=.6;},
    cheer(){if(charge){destroy(charge);charge=null;}shotEvent=null;this.play('Cheer',1,true);this._atkT=.8;},
    update(dt){if(disposed)return;mixer.update(dt);if(shotEvent&&!shotEvent.fired){shotEvent.left-=dt;if(charge&&group.parent){charge.position.copy(tipPosition());charge.rotation.z+=dt*6;charge.scale.setScalar(.25+.9*(1-Math.max(0,shotEvent.left)/shotEvent.initial));}if(shotEvent.left<=0){shotEvent.fired=true;launch(shotEvent);}}
      for(let i=shots.length-1;i>=0;i--){const x=shots[i];x.t+=dt;const step=Math.min(dt,Math.max(0,x.life));x.life-=dt;const from=x.shot.position.clone();x.shot.position.addScaledVector(x.dir,x.speed*step);const contact=x.onStep?.(from,x.shot.position);if(contact){x.shot.position.set(contact.x,x.shot.position.y,contact.z);burst(x.shot.position,x.dir,magic?'magic':'bolt');clearShot(x);shots.splice(i,1);continue;}for(const r of x.shot.userData.rings||[]){r.rotation.z+=dt*9;r.rotation.y+=dt*4;}if(x.life<=0){if(x.land){x.onLand?.(x.land);burst(x.land,x.dir,'magic');}else if(opt.preview)burst(x.shot.position,x.dir,magic?'magic':'bolt');clearShot(x);shots.splice(i,1);}}
      tickEffects(dt);tickBladeTrail(dt);
      if(this._atkT>0){if(this._layer&&this._layer.on)this._layer.setMove(_curPlayerMoving(),_curPlayerSpeed());this._atkT-=dt;if(this._atkT<=0){this._atkT=0;shotEvent=null;if(this._layer&&this._layer.on)this._layer.off();/* v10.8(#45207): 공격 끝나고 이동 중이면 Idle 로 떠다니지 않고 즉시 Running_A 로 자연 연결 */const _sp=_curPlayerSpeed();this.play(_sp>0.8?'Running_A':'Idle');}}
      _heroMotionTick(this,dt);},
    dispose(){disposed=true;_clearHeroFx(this);try{if(D.V143VFX&&D.V143VFX.clearOwner)D.V143VFX.clearOwner(this);}catch(e){}this._swing=null;if(this._mr)_resetMotionRoot(this._mr);if(bladeTrail){destroy(bladeTrail.mesh);bladeTrail=null;}if(charge){destroy(charge);charge=null;}for(const x of shots)clearShot(x);shots.length=0;for(const e of effects)destroy(e.root);effects.length=0;mixer.stopAllAction();mixer.uncacheRoot(model);for(const m of owned)m.dispose();for(const t of ownedTextures)t.dispose();for(const gg of ownedGeos)gg.dispose();},
    inspect(){return {weapon:prop.name,offhand:shieldProp?.name||null,shot:!!shotEvent,bodyHeight:rawH*_fitBaseS,fitScale:_fitBaseS,visibleEquipment:[...boneR.children,...boneL.children].filter(x=>x.visible).map(x=>x.name),projectiles:shots.length,effects:effects.length,bladeTrailPoints:bladeTrail?.points.length||0,charging:!!charge,clothTextures:ownedTextures.size,attack:acts.Attack.getClip().name,attack2:acts.Attack2?acts.Attack2.getClip().name:null,attack3:acts.Attack3?acts.Attack3.getClip().name:null,skill:acts.Skill?acts.Skill.getClip().name:null,motions:Object.keys(acts),motionCount:Object.keys(acts).length,lastMotion:this._motion||null,combo3Step:(this._combo3?this._combo3.step:0),swing:(this._swing?{type:this._swing.type,step:this._swing.step}:null),motionFx:(this._motionFx||[]).length,weaponOn,armorOn,shieldOn,propVisible:prop.visible,shieldVisible:shieldProp?shieldProp.visible:null,hiddenArmorParts:(()=>{const out=[];model.traverse(o=>{if(o.name&&!o.visible&&/Helmet|Cape|Hat/.test(o.name))out.push(o.name);});return out;})(),casualPieces:(()=>{let n=0;model.traverse(o=>{if(o.userData&&o.userData.casualProxy&&(o.isMesh||o.isSkinnedMesh))n++;});return n;})(),hiddenBodyParts:(()=>{const out=[];model.traverse(o=>{if(o.name&&!o.visible&&/_(Body|ArmLeft|ArmRight|LegLeft|LegRight)$/.test(o.name))out.push(o.name);});return out;})()};}
  };
  _initMotionRuntime(api, fit, fit.position.y, fit.scale.y);
  /* v134: 네이티브 리그(knight·ranger·mage)도 실제 3D GLB 무기·보조로 교체 — 원본 내장 무기는 재질 visible=false 로만 숨겨 검광·발사 로직 유지 */
  try { if (D.V134W && D.V134W.equip) D.V134W.equip({ cls, gear, mode: 'native', bones: { R: boneR, L: boneL }, prop, shieldProp, model, group, api }); } catch (e) {}
  api._previewMode = !!opt.preview;
  api._weaponKey = atkKind==='melee'?(unarmed?'fist':'sword'):(atkKind==='magic'?'staff':'bow');
  _makeHeroLayer(api, mixer, acts);
  if(previewCloth) api.setPreviewTint = setPreviewTint;
  return api;
}


/* ================================================================ v83(#54351): 성기사·흑기사 갑옷(투구) 해제 — 얼굴(43333 눈) 노출
   성기사(paladin)·흑기사(blackknight) GLB 는 투구가 머리 메시 자체라서 갑옷을 벗기면 머리가 아예 없었다.
   → 갑옷 해제(armorOn=false) 시: ① 갑옷·투구 메시 전부 숨김 ② 스타터와 같은 흰 반팔티·파란 반바지·운동화 캐주얼 프록시
     ③ 같은 KayKit 리그의 기본 머리(Knight_Head, GLB 2D 텍스처의 짙은 갈색 타원 + 흰 반짝이 43333 눈)를 정적 메시로 구워 head 뼈에 부착. */
const _V83_CASUAL = {
  paladin:    { hide: /^Paladin_/,    helm: /^Paladin_Helmet/,    hr: 1.00, ar: 1.00, lr: 1.00, headFit: 0.86 },
  blackknight:{ hide: /^BlackKnight_/, helm: /^BlackKnight_Head/, hr: 1.17, ar: 1.35, lr: 1.11, headFit: 0.84, headMul: 1.18 }, /* v87: 넓은 어깨 대비 작아 보이던 투구 해제 머리 1.18× */
  /* v85: v96 나머지 5클래스 — GLB 메시 이름 실측(assets/heroes/*.glb) 후 얼굴(Head)은 그대로 두고 몸통·팔·다리·모자/장식만 숨겨 캐주얼 프록시로 교체 */
  ninja:      { hide: /^Ninja_(ArmLeft|ArmRight|Chest|LegLeft|LegRight|Headband|Mask)$/, helm: /^Ninja_Head$/, hr: 1.00, ar: 1.00, lr: 1.00, headFit: 1.0, nativeHead: true },
  witch:      { hide: /^Witch_(ArmLeft|ArmRight|Body|LegLeft|LegRight|Hat)$/, helm: /^Witch_Head$/, hr: 1.00, ar: 1.00, lr: 1.00, headFit: 1.0, nativeHead: true }, /* v86: Witch_Glasses_* 는 얼굴 파츠라 유지(실렌더 확인) */
  vampire:    { hide: /^Vampire_(ArmLeft|ArmRight|Body|LegLeft|LegRight|WingLeft|WingRight)$/, helm: /^Vampire_Head$/, hr: 1.00, ar: 1.00, lr: 1.00, headFit: 1.0, nativeHead: true },
  druid:      { hide: /^Druid_(ArmLeft|ArmRight|Body|LegLeft|LegRight|Backpack)$/, helm: /^Druid_Head$/, hr: 1.00, ar: 1.00, lr: 1.00, headFit: 1.0, nativeHead: true },
  cleric:     { hide: /^Cleric_(ArmLeft|ArmRight|Body|LegLeft|LegRight|HolyWater(_\d+)?)$/, helm: /^Cleric_Head$/, hr: 1.00, ar: 1.00, lr: 1.00, headFit: 1.0, nativeHead: true } /* v86: GLTFLoader 가 다중 프리미티브를 Cleric_HolyWater_1/_2 로 분할 → 접미사 허용 */
};
let _v83HeadGeo = null, _v83HeadMat = null;
function _v83BakeKnightHead(){
  if (_v83HeadGeo && _v83HeadMat) return true;
  try {
    const H = (W.ASSETS && W.ASSETS.heroes) || {};
    const src = H.knight; if (!src || !src.scene) return false;
    let hm = null; src.scene.traverse(o => { if (!hm && (o.isSkinnedMesh || o.isMesh) && /^Knight_Head$/.test(o.name || '')) hm = o; });
    if (!hm || !hm.geometry || !hm.geometry.attributes || !hm.geometry.attributes.position) return false;
    const hb = src.scene.getObjectByName('head'); if (!hb) return false;
    src.scene.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(hb.matrixWorld).invert();
    const g = hm.geometry; const pa = g.attributes.position, uva = g.attributes.uv;
    const n = pa.count; const pos = new Float32Array(n * 3); const uv = new Float32Array(n * 2);
    const v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(pa, i);
      try { if (hm.isSkinnedMesh && hm.boneTransform) hm.boneTransform(i, v); else if (hm.isSkinnedMesh && hm.applyBoneTransform) hm.applyBoneTransform(i, v); } catch (e) {}
      v.applyMatrix4(hm.matrixWorld).applyMatrix4(inv);
      pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
      if (uva) { uv[i * 2] = uva.getX(i); uv[i * 2 + 1] = uva.getY(i); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (uva) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (g.index) geo.setIndex(Array.from(g.index.array));
    geo.computeVertexNormals(); geo.computeBoundingBox();
    _v83HeadGeo = geo; _v83HeadMat = hm.material || null;
    return !!(geo && _v83HeadMat);
  } catch (e) { return false; }
}
function _v83ApplyMysteryCasual(cls, model, opt){
  const spec = _V83_CASUAL[cls]; if (!spec || !THREE.CapsuleGeometry) return null;
  const height = (opt && opt.height) || 1.42; const k = height / 1.42;
  /* ① 투구·갑옷 전체 박스(머리 배치 기준) → 숨김 */
  model.updateMatrixWorld(true);
  const helBox = new THREE.Box3();
  model.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && o.name && spec.helm.test(o.name)) helBox.expandByObject(o); });
  let hidden = 0;
  const hiddenNames = [];
  model.traverse(o => { if ((o.isMesh || o.isSkinnedMesh) && o.name && spec.hide.test(o.name)) { o.visible = false; hidden++; hiddenNames.push(o.name); } });
  if (!hidden || helBox.isEmpty()) return null;
  model.updateMatrixWorld(true);
  const ownedMats = [], ownedGeos = [];
  const mkMat = (hex, r) => { const m = new THREE.MeshStandardMaterial({ color: hex, roughness: r, metalness: 0.02, envMapIntensity: 0.45 }); ownedMats.push(m); return m; };
  const M = { shirt: mkMat(0xf7f6f1, 0.90), shorts: mkMat(0x3d72c7, 0.86), skin: mkMat(0xf3b990, 0.82), shoe: mkMat(0xf2f4f7, 0.72), sole: mkMat(0xc3c9d4, 0.82) };
  const UP = new THREE.Vector3(0, 1, 0);
  const attachList = [];
  const put = (o, bn) => { attachList.push([bn, o]); return o; };
  function capsuleBetween(a, b, radius, extend, mat) {
    const d = new THREE.Vector3().subVectors(b, a); const len = d.length(); const dir = d.clone().normalize();
    const total = Math.max(2 * radius + 0.004 * k, len + (extend || 0) * k); const midLen = Math.max(0.004 * k, total - 2 * radius);
    const m = new THREE.Mesh(new THREE.CapsuleGeometry(radius, midLen, 8, 18), mat);
    m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(UP, dir);
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.userData.casualProxy = true; ownedGeos.push(m.geometry);
    return m;
  }
  function meshOf(geo, mat) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.userData.casualProxy = true; ownedGeos.push(geo); return m; }
  const bp = {};
  const bn = { hips: 'hips', chest: 'chest', spine: 'spine',
    uaL: 'upperarml', laL: 'lowerarml', wrL: 'wristl', haL: 'handl', hsL: 'handslotl',
    uaR: 'upperarmr', laR: 'lowerarmr', wrR: 'wristr', haR: 'handr', hsR: 'handslotr',
    ulL: 'upperlegl', llL: 'lowerlegl', ftL: 'footl', toL: 'toesl',
    ulR: 'upperlegr', llR: 'lowerlegr', ftR: 'footr', toR: 'toesr' };
  for (const key in bn) { const b = model.getObjectByName(bn[key]); bp[key] = b ? b.getWorldPosition(new THREE.Vector3()) : null; }
  if (!bp.hips || !bp.chest || !bp.uaL || !bp.laL || !bp.uaR || !bp.laR || !bp.ulL || !bp.llL || !bp.ftL || !bp.ulR || !bp.llR || !bp.ftR) return null;
  const hr = spec.hr, ar = spec.ar, lr = spec.lr;
  const shY = (bp.uaL.y + bp.uaR.y) * 0.5, hipY = bp.hips.y, cx = bp.hips.x;
  /* ② 흰 반팔티 몸통 (chest) */
  const torsoTop = shY + 0.13 * k, torsoBot = hipY + 0.11 * k, torsoH = Math.max(0.4 * k, torsoTop - torsoBot), torsoR = 0.265 * k * hr;
  const torso = meshOf(new THREE.CapsuleGeometry(torsoR, Math.max(0.02 * k, torsoH - 2 * torsoR), 10, 26), M.shirt);
  torso.scale.set(1.0, 1.0, 0.78); torso.position.set(cx, (torsoTop + torsoBot) * 0.5, bp.hips.z || 0); put(torso, 'chest');
  /* ③ 파란 반바지 골반 (hips) */
  const pelvis = meshOf(new THREE.SphereGeometry(0.17 * k, 24, 16), M.shorts);
  pelvis.scale.set(1.64 * hr, 0.88, 1.12 * hr); pelvis.position.set(cx, hipY + 0.152 * k, bp.hips.z || 0); put(pelvis, 'hips');
  /* ④ 팔·다리 */
  for (const side of [1, -1]) {
    const L = side > 0;
    const ua = L ? bp.uaL : bp.uaR, la = L ? bp.laL : bp.laR, wr = L ? bp.wrL : bp.wrR, ha = L ? bp.haL : bp.haR, hs = L ? bp.hsL : bp.hsR;
    const ul = L ? bp.ulL : bp.ulR, ll = L ? bp.llL : bp.llR, ft = L ? bp.ftL : bp.ftR, to = L ? bp.toL : bp.toR;
    const sfx = L ? 'l' : 'r';
    put(capsuleBetween(ua, la, 0.078 * k * ar, 0.10, M.skin), 'upperarm' + sfx);
    if (la) {
      const ad = new THREE.Vector3().subVectors(la, ua); const aDir = ad.clone().normalize();
      const sleeve = meshOf(new THREE.CapsuleGeometry(0.104 * k * ar, 0.040 * k, 8, 18), M.shirt);
      sleeve.position.copy(ua).addScaledVector(aDir, 0.050 * k); sleeve.quaternion.setFromUnitVectors(UP, aDir); put(sleeve, 'upperarm' + sfx);
    }
    if (wr) put(capsuleBetween(la, wr, 0.070 * k * ar, 0.10, M.skin), 'lowerarm' + sfx);
    if (ha && hs) {
      const hand = meshOf(new THREE.SphereGeometry(0.078 * k * ar, 16, 12), M.skin);
      hand.scale.set(1.0, 1.12, 1.05); hand.position.addVectors(ha, hs).multiplyScalar(0.5); put(hand, 'hand' + sfx);
    }
    put(capsuleBetween(ul, ll, 0.090 * k * lr, 0.10, M.skin), 'upperleg' + sfx);
    if (ll) {
      const ld = new THREE.Vector3().subVectors(ll, ul); const lDir = ld.clone().normalize();
      const cuff = meshOf(new THREE.CapsuleGeometry(0.118 * k * lr, 0.030 * k, 8, 18), M.shorts);
      cuff.position.copy(ul).addScaledVector(lDir, 0.020 * k); cuff.quaternion.setFromUnitVectors(UP, lDir); put(cuff, 'upperleg' + sfx);
    }
    if (ft) put(capsuleBetween(ll, ft, 0.080 * k * lr, 0.10, M.skin), 'lowerleg' + sfx);
    if (ft && to) {
      const fd = new THREE.Vector3().subVectors(to, ft); fd.y = 0; const yaw = Math.atan2(fd.x, fd.z);
      const fwd = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      const shoe = meshOf(new THREE.SphereGeometry(0.10 * k, 20, 14), M.shoe);
      shoe.scale.set(1.14, 0.78, 1.95); shoe.position.copy(ft).addScaledVector(fwd, 0.058 * k); shoe.position.y = 0.078 * k;
      shoe.quaternion.setFromAxisAngle(UP, yaw); put(shoe, 'foot' + sfx);
      const sole = meshOf(new THREE.SphereGeometry(0.10 * k, 20, 10), M.sole);
      sole.scale.set(1.20, 0.26, 2.02); sole.position.copy(shoe.position); sole.position.y = 0.038 * k;
      sole.quaternion.copy(shoe.quaternion); put(sole, 'foot' + sfx);
    }
  }
  let attached = 0;
  for (const [boneName, o] of attachList) { const b = model.getObjectByName(boneName); if (b) { b.attach(o); attached++; } }
  /* ⑤ 얼굴(머리) — Knight_Head 를 정적 메시로 구워 head 뼈에 부착 */
  let headOk = !!spec.nativeHead; /* v85: 신규 5클래스는 원래 Head 메시가 살아 있으므로 Knight_Head 베이크는 성기사·흑기사 전용 */
  try {
    if (!spec.nativeHead && _v83BakeKnightHead()) {
      const hb = model.getObjectByName('head');
      if (hb) {
        const geo = _v83HeadGeo; const bb = geo.boundingBox;
        const gs = new THREE.Vector3(); bb.getSize(gs); const gc = new THREE.Vector3(); bb.getCenter(gc);
        const targetH = helBox.max.y - helBox.min.y; const targetW = helBox.max.x - helBox.min.x;
        let sc = (targetH * spec.headFit) / Math.max(0.001, gs.y);
        if (targetW > 0) sc = Math.min(sc, (targetW * 1.12) / Math.max(0.001, gs.x));
        const mat = _v83HeadMat.clone(); if (mat.map && W._aniso) mat.map = W._aniso(mat.map, 4); if (mat.envMapIntensity != null) mat.envMapIntensity = 0.78;
        const fm = (W.toonifyMat ? W.toonifyMat(mat) : mat); ownedMats.push(mat);
        const headMesh = new THREE.Mesh(geo, fm); headMesh.name = 'v83CasualHead'; headMesh.castShadow = true; headMesh.receiveShadow = true; headMesh.frustumCulled = false;
        const hcx = (helBox.min.x + helBox.max.x) * 0.5, hcz = (helBox.min.z + helBox.max.z) * 0.5;
        const headBottom = helBox.min.y + targetH * 0.05;
        /* v87: 클래스별 headMul(흑기사 1.18×) — 목 기준점(하단 중앙) 고정으로 비율만 키운다 */
        const hs = sc * (spec.headMul || 1);
        headMesh.scale.setScalar(hs);
        headMesh.position.set(hcx - gc.x * hs, headBottom - bb.min.y * hs, hcz - gc.z * hs + 0.02 * k);
        headMesh.updateMatrixWorld(true);
        hb.attach(headMesh); headOk = true;
      }
    }
  } catch (e) { headOk = false; }
  return { hidden, hiddenNames, attached, headOk, pieces: (model.traverse(o => {}), 0) };
}

/* 클래스 히어로 모델 (KayKit 4종 + 레인저는 로그 모델 초록 틴트) */
W.makeClassHero = function(cls, opt){
  opt = opt || {};
  const def = D.HERO_CLASSES[cls] || D.HERO_CLASSES.knight;
  const bank = W.ASSETS.heroes || {};
  if(D.STARTER_RIGS[cls]){const native=bank[cls];if(!native)return null;return nativeRigHero(cls,opt,native,opt.preview?{gearLv:1,tint:opt.tint,equipStyle:'A'}:(W.heroGear?W.heroGear():{gearLv:1}));}
  const g = bank[cls] || W.ASSETS.hero || W.ASSETS.heroes && W.ASSETS.heroes.knight;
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
      o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
      if (o.material) {
        const mm = o.material.clone(); mm.userData = mm.userData || {};
        if (mm.map && W._aniso) mm.map = W._aniso(mm.map, 4);
        if (mm.envMapIntensity != null) mm.envMapIntensity = 0.78;
        if (def.tint && mm.color) mm.color.lerp(new THREE.Color(def.tint), 0.42);
        if (tintHex != null && mm.color) { mm.color.lerp(new THREE.Color(tintHex), mm.map ? 0.62 : 0.5); }
        if (W.heroEmissiveFix === undefined) W.heroEmissiveFix = 1;
        if (gear.glow > 0 && mm.emissive) { mm.emissive.setHex(0x334466); mm.emissiveIntensity = gear.glow * 0.25; }
        o.material = (W.toonifyMat ? W.toonifyMat(mm) : mm);   /* v46(#47515): 히어로 ① 툰 명암만 */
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
        /* v65(#52151): 공유 클립의 position/scale 트랙은 KayKit Rig_Medium(전사) 기준 값이라 Rig_Large(흑기사) 본 간격을 덮어써 짜부라뜨렸다 → 뼈 '회전(quaternion)' 트랙만 남긴다 */
      const tr = c0.tracks.filter(t => { const n = t.name || ''; const dot = n.lastIndexOf('.'); const node = n.substring(0, dot); const prop = dot >= 0 ? n.substring(dot + 1) : ''; return prop === 'quaternion' && _boneSet.has(node) && !/^(root|hips)$/i.test(node); });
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
  /* v65(#52151): 장착 무기 종류별 공격 모션 — 맨손이면 모든 클래스 주먹/찌르기, 신규 7클래스는 무기 카테고리(망치·대검=양손 강타 · 지팡이·홀=시전 · 단검=찌르기 콤보) 클립 */
  const _wmKey = weaponMotionKey(cls, gear), _wm = WEAPON_MOTIONS[_wmKey];
  const _catFirst = (!!V96_NEW_CLASSES[cls]) || (_wmKey === 'fist' && !opt.preview);
  const _a = _wm.atk;
  const _cl = _catFirst ? [_a[0], _a[1] || _a[0], _a[2] || _a[0], _a[3] || _a[0]] : [def.atkClip || _a[0], def.atkClip2 || _a[1], def.atkClip3 || _a[2], def.atkClip4 || _a[3]];
  take('Attack', [_cl[0], '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Chop']); take('Attack2', [_cl[1], '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Chop', '1H_Melee_Attack_Stab']);
  take('Attack3', [_cl[2], '1H_Melee_Attack_Chop', '1H_Melee_Attack_Stab', '2H_Melee_Attack_Slice', '2H_Melee_Attack_Chop']);
  /* v50(#48830): 기사 4연타 — knight.glb 내장 정면 1H 클립 4종(가로→대각→내려찍기→찌르기). 뒤로 도는 2H_Melee_Attack_Spin 은 절대 제외 */
  take('Attack4', [_cl[3], '1H_Melee_Attack_Stab', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Chop']);
  /* v65: 스킬 모션도 무기 카테고리 기준 — 기존 버서커(회전 베기)만 Spin 유지, 나머지 근접 스킬은 Throw 대신 무기 강타 */
  const _skillWant = (cls === 'barbarian' && byName['2H_Melee_Attack_Spin']) ? '2H_Melee_Attack_Spin' : ((def.skillClip && byName[def.skillClip]) ? def.skillClip : _wm.skill);
  take('Skill', [_skillWant, def.skillClip, '1H_Melee_Attack_Chop', 'Throw', 'Spellcast_Raise']);
  take('Block', ['Block', 'Blocking']); take('Blocking', ['Blocking']);
  take('Dodge', ['Dodge_Forward', 'Dodge_Backward']); take('Dodge2', ['Dodge_Backward', 'Dodge_Forward']); take('Cheer', ['Cheer']); take('Hit', ['Hit_A']); take('Spell', ['Spellcast_Shoot', 'Spellcast_Raise']); take('Spellcast_Shoot', ['Spellcast_Shoot']); take('Spellcast_Raise', ['Spellcast_Raise']); take('Spellcasting', ['Spellcasting']); take('Throw', ['Throw']); take('Jump', ['Jump_Full_Short', 'Jump_Idle', 'Jump_Land']); take('Walk', ['Walking_A']); take('Run', ['Running_A', 'Running_B']); take('PickUp', ['PickUp']); take('Use_Item', ['Use_Item']); take('Interact', ['Interact']);
  /* v10.8: 내장 30개 클립 전부 이름으로 해제 */
  Object.keys(byName).forEach(n => { if (!acts[n]) acts[n] = mixer.clipAction(byName[n]); });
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
        if (Math.abs(k - 1) > 0.02) { const _p0 = model.position.y; model.scale.multiplyScalar(k); _normScaleFix = model.scale.x; _normPosFix = k * (_p0 - yMin); model.position.y = _normPosFix; model.updateMatrixWorld(true); }
        W._lastHeroNorm = { cls, k: +k.toFixed(3), hNow: +hNow.toFixed(2), yMin: +yMin.toFixed(2) };
      }
    } catch (e) {}
  }
  const group = new THREE.Group();
  /* v114: 그룹(필드/던전 루프가 매 프레임 위치·회전·스케일을 덮어씀)과 분리된 모션 루트 — 절차적 기울임·점프·스쿼시 전담 */
  const motionRoot = new THREE.Group(); motionRoot.name = 'CPLHeroMotion';
  motionRoot.add(model); group.add(motionRoot);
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
  /* v65(#52151): Mystery 7클래스 그립 재교정 — v10.0 의 rx+π(뒤집기)는 무기를 뒤/옆으로 꺾어 망치·대검이 허리·망토를 관통했다.
     이 리그(Rig_Medium/Rig_Large)는 KayKit 과 같은 손뼈 축이므로 rx≈0 기준으로 앞·위를 향하게 세운다. */
  const _isMystery = ['paladin', 'blackknight', 'cleric', 'witch', 'ninja', 'vampire', 'druid'].indexOf(cls) >= 0;
  const wr = _isMystery ? (cls === 'ninja' || cls === 'vampire' ? { rx: 0.0, rz: -0.08, py: 0.01 } : { rx: -0.2, rz: 0.15, py: 0.02 }) : cls === 'ranger' ? { rx: 0.05, rz: 0.2, py: 0.0, ry: 0.15 } : cls === 'mage' ? { rx: 0.15, rz: 0.12, py: 0.02 } : cls === 'barbarian' ? { rx: -0.1, rz: -0.1, py: 0.02 } : cls === 'rogue' ? { rx: 0.0, rz: -0.08, py: 0.01 } : { rx: 0.05, rz: -0.12, py: 0.02 };
  attachToBone(boneR, prop, wr);
  /* v9.8-C: 쌍단검(로그·닌자·뱀파이어)은 왼손에도 같은 단검 1자루를 손뼈(handslotl)에 부착 */
  let propL = null;
  if (cls === 'rogue' || cls === 'ninja' || cls === 'vampire') {
    propL = buildWeaponProp('rogue', gear.gearLv, gear.equipStyle || 'A');
    attachToBone(boneL, propL, { rx: 0.0, rz: 0.08, py: 0.01, ry: -0.1 });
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
  /* v168: 무기 글로우 2D Sprite → 소형 3D 다면체 오브(NormalBlending · 저투명 · 화이트아웃 0) */
  const glowSp = gear.glow > 0 ? new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(def.color), transparent: true, opacity: 0.5 * Math.min(1, gear.glow), depthWrite: false, blending: THREE.NormalBlending, toneMapped: false })) : null;
  if (glowSp) { glowSp.name = 'heroGearGlow3D'; glowSp.position.set(0.34, 1.0, 0.18); glowSp.scale.setScalar(0.34); group.add(glowSp); }
  /* v10.8: 무기·방패 완전 해제 상태 반영 */
  const weaponOnC = gear.weaponOn !== false, shieldOnC = gear.shieldOn !== false;
  if (!weaponOnC) { try { prop.visible = false; } catch (e) {} const pl = (boneL && boneL.children.find(c => c.name === 'held_prop') || null); if (pl && (cls === 'rogue' || cls === 'ninja' || cls === 'vampire')) pl.visible = false; }
  if (!shieldOnC && shieldProp) { try { shieldProp.visible = false; } catch (e) {} }
  /* v83(#54351): 성기사·흑기사 갑옷(투구) 해제 — 갑옷 숨김 + 캐주얼 프록시 + 43333 눈 얼굴 노출 · v85: v96 5클래스 확장 */
  let _v83Casual = null;
  if (gear.armorOn === false && _V83_CASUAL[cls]) { try { _v83Casual = _v83ApplyMysteryCasual(cls, model, opt); } catch (e) { _v83Casual = null; } }
  // 발밑 접지 그림자
  try { W.addContactShadow && W.addContactShadow({ group, height: 1.42 }, 0.5, 0.55); } catch (e) {}
  const api = {
    cls, group, model, motionRoot, mixer, acts, animSrc, clipCount: Object.keys(byName).length, cur: 'Idle', height: 1.42, prop, glowSp, gearLv: gear.gearLv, shieldProp, casual: !!_v83Casual, casualInfo: _v83Casual,
    boneR, boneL, propL: propL || null,
    play(n, ts, once){
      if (this._layer && this._layer.on) this._layer.off();
      n = _aliasAct(n, acts); let a = acts[n] || acts.Idle; if (!a) return;
      if (this.cur === n && !once) { if (ts) a.timeScale = ts; return; }
      const pv = acts[this.cur]; a.reset(); a.timeScale = ts || 1;
      if (once) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else { a.setLoop(THREE.LoopRepeat, Infinity); a.clampWhenFinished = false; }
      if (pv && pv !== a && pv.isRunning()) { a.play(); try { a.crossFadeFrom(pv, 0.1, false); } catch (e) {} } else { a.fadeIn(0.1).play(); }
      this.cur = n; if (once) this._onceT = a.getClip().duration;
    },
    attack(opt){
      opt = opt || {}; const target = opt.dur || 0.42;
      /* v114: 3연타 콤보 사이클 — 1타 가로베기 → 2타 올려베기/찌르기 → 3타 회전/점프 강타 (무기별 GLB 보유 클립 자동 선택) */
      const _wk = weaponMotionKey(cls, gear); this._weaponKey = _wk;
      let name = 'Attack', _step = 0; const _isSkill = !!opt.skill && !!acts.Skill;
      if (_isSkill) { name = 'Skill'; _step = 3; }
      else { _step = _advanceCombo3(this, _nowMs()); name = pickComboMotion(_wk, _step, acts); if (!acts[name]) name = 'Attack'; }
      const clip = acts[name] || acts.Idle; const cd0 = clip && clip.getClip ? clip.getClip().duration : 1.0;
      const ts = Math.max(1.2, Math.min(3.6, cd0 / Math.max(0.18, target)));
      /* v52: 달리며 공격 — 이동 중이면 하체 Running + 상체 Attack 레이어 동시 재생 (발이 멈추지 않는다) */
      const _spd = _curPlayerSpeed(); let _lay = false;
      this._inAttack = true;
      try { _lay = (!opt.preview) && _spd > 0.8 && this._layer && this._layer.enter(name, ts, _spd); } catch (e) { _lay = false; } finally { this._inAttack = false; }
      if (_lay) { this.cur = name; } else { this.play(name, ts, true); }
      this._lastCurSeen = this.cur;
      this._atkT = target; this._atkName = name; this._motion = name; this._layered = !!_lay; this._comboStep = _isSkill ? 0 : _step;
      _beginSwing(this, { type: _isSkill ? 'skill' : 'atk', step: _isSkill ? 3 : _step, dur: target, kind: _kindForKey(_wk), variant: _isSkill ? 'slash' : comboVariant(_wk, _step), motion: name, noSpin: /spin/i.test(String(name || '')), preview: !!opt.preview });
      return { duration: target, release: target * (_isSkill ? 0.56 : 0.38), motion: name, layered: !!_lay, combo3: _isSkill ? 0 : _step };
    },
    block(){ this.play('Block', 1.6, true); this._atkT = 0.4; },
    dash(){ this.play('Dodge', 1.8, true); this._atkT = 0.32; _beginSwing(this, { type: 'dash', variant: 'fwd', dur: 0.30, kind: 'melee', preview: !!opt.preview }); },
    dodgeBack(){ this.play('Dodge2', 1.8, true); this._atkT = 0.32; _beginSwing(this, { type: 'dash', variant: 'back', dur: 0.30, kind: 'melee', preview: !!opt.preview }); },
    pickUp(){ this.play('PickUp', 1.4, true); this._atkT = 0.55; },
    useItem(){ this.play('Use_Item', 1.4, true); this._atkT = 0.55; },
    interact(){ this.play('Interact', 1.3, true); this._atkT = 0.6; },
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
      if (this._atkT > 0) { if (this._layer && this._layer.on) this._layer.setMove(_curPlayerMoving(), _curPlayerSpeed()); this._atkT -= dt; if (this._atkT <= 0 && this.cur !== 'Idle' && this.cur !== 'Running_A' && this.cur !== 'Walking_A') { if (this._layer && this._layer.on) this._layer.off(); const _sp = _curPlayerSpeed(); this.play(_sp > 0.8 ? 'Running_A' : 'Idle'); } }
      _heroMotionTick(this, dt);
    },
    dispose(){ _clearHeroFx(this); try { if (D.V143VFX && D.V143VFX.clearOwner) D.V143VFX.clearOwner(this); } catch (e) {} this._swing = null; if (this._mr) _resetMotionRoot(this._mr); try { mixer && mixer.stopAllAction && mixer.stopAllAction(); } catch (e) {} }
  };
  _initMotionRuntime(api, motionRoot, 0, 1);
  /* v134: 실제 3D GLB 무기·보조 장착 (equipWeapon/equipShield → GLTFLoader 캐시 · 실패 시 기존 프로시저럴 폴백) */
  try { if (D.V134W && D.V134W.equip) D.V134W.equip({ cls, gear, mode: 'generic', bones: { R: boneR, L: boneL }, prop, propL, shieldProp, model, group, api }); } catch (e) {}
  api._previewMode = !!opt.preview;
  api._weaponKey = weaponMotionKey(cls, gear);
  _makeHeroLayer(api, mixer, acts);
  return api;
};

D.creatorCameraDistance=function(aspect,action=false){const v=Math.tan(34*Math.PI/360),a=Math.max(.35,aspect||1);return Math.max(action?4.75:3.85,(action?1.63:.99)/(v*a)+.30);};
/* 필드 히어로 교체 */
W.setHeroClass = function(cls){
  if (!D.HERO_CLASSES[cls]) return false;
  D.game.hero = D.game.hero || { cls: 'knight', gearLv: 1 };
  const h = D.game.hero; const prev = h.cls || 'knight';
  h.cls = cls;
  /* v77(#53937): 선택/해금한 클래스의 기본 무기 + 방패만 보유로 기록 (새 게임 2/60 · 다른 클래스 기본 장비는 그 클래스를 고를 때 획득) */
  try { h.owned = h.owned || {}; h.owned[cls + '_w0'] = true; h.owned[cls + '_s0'] = true; if (prev !== cls && D.defaultEquip) h.equip = D.defaultEquip(cls); } catch (e) {}
  D.save();
  W.refreshFieldHero();
  return true;
};
W.refreshFieldHero = function(){
  W.syncHeroHealth?.();
  const Fd = W.field; if (!Fd || !Fd.scene) return;
  if (Fd.hero && Fd.hero.group) { try { Fd.hero.dispose?.(); Fd.scene.remove(Fd.hero.group); Fd._atkQueue=[]; } catch (e) {} }
  Fd.hero = W.makeClassHero((D.game.hero || {}).cls || 'knight');
  if (Fd.hero) { Fd.hero.group.position.set(Fd.player.x, Fd.player.y, Fd.player.z); Fd.scene.add(Fd.hero.group); }
  Fd.heroRollT = 0; Fd._atkQueue = [];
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
      if (D.V143VFX && Fd.scene) D.V143VFX.sparks(Fd.scene, p.x + Math.sin(p.facing) * 1.1, 1.0, p.z + Math.cos(p.facing) * 1.1, { count: 10, color: col, dirX: Math.sin(p.facing), dirZ: Math.cos(p.facing), up: 1.6 });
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
  const _bare = g.weaponOn === false; /* v69(#50299): 맨손이면 던전도 주먹 근접 연출 */
  const fx = G.fx; /* v52: 조이스틱 입력 중이면 슬래시 방향도 조이스틱 방향 우선 */
  const _jaS = W.joyAim ? W.joyAim('dungeon') : null; const ang = _jaS ? _jaS.angle : Math.atan2(bx - px, bz - pz);
  /* v114: 던전 무기 스윙 검기 + 히트 스파크 — v167: 2D Sakuga → LowPolyVFX 3D(미탑재 시에만 Sakuga 폴백) */
  if (_bare) { try { if (G.scene) { const _stpB = ((Math.max(1, state.combo || 1)) - 1) % 3; const _hbx = bx + (Math.random() - 0.5) * 0.5, _hbz = bz + (Math.random() - 0.5) * 0.5; _heroSak3D(G.scene, 'hit_spark_light', { x: _hbx, y: 1.35, z: _hbz, pal: 'impact_amber', size: 1.0, plain: true }); } } catch (e) {} } else try { if (G.scene) {
    const _pal = (D.Sakuga && D.Sakuga.palForClass) ? D.Sakuga.palForClass(g.cls) : 'azure_steel'; const _dx = Math.sin(ang), _dz = Math.cos(ang);
    const _stp = ((Math.max(1, state.combo || 1)) - 1) % 3;
    const _k = g.cls === 'barbarian' ? (state.combo % 3 === 0 ? 'slash_spin' : 'slash_overhead') : g.cls === 'mage' ? ['slash_rising', 'slash_spin', 'ground_slam'][_stp] : g.cls === 'rogue' ? ['slash_cross', 'slash_horizontal', 'slash_rising'][_stp] : g.cls === 'ranger' ? 'thrust_pierce' : ['slash_horizontal', 'slash_rising', 'slash_spin'][_stp];
    const _stpPal = g.cls === 'knight' ? ['azure_steel', 'impact_amber', 'crimson_fury'][_stp] : _pal;
    /* v168: D.Sakuga.play 폴백 삭제 — 3D LowPolyVFX(_heroSak3D) 단일 경로(2D 스프라이트 0) */
    /* v170(#70417): 던전 기본 공격 = 담백한 단일 얇은 아크 + 작은 스파크만 (십자·슬램·큰 별 없음) */
    _heroSak3D(G.scene, _k, { x: bx - _dx * 0.6, y: 1.2, z: bz - _dz * 0.6, pal: _stpPal, size: Math.max(2.0, (g.range || 2.6) * [0.82, 0.86, 0.94][_stp]), flip: _dx < -0.08, rot: _dx >= 0 ? 0.08 : -0.08, dir: ang, plain: true });
    /* v170(#70417): 3타 십자·그라운드 슬램 제거 */
    const _hhx = bx + (Math.random() - 0.5) * 0.8, _hhz = bz + (Math.random() - 0.5) * 0.8;
    _heroSak3D(G.scene, 'hit_spark_light', { x: _hhx, y: 1.5, z: _hhz, pal: _stpPal, size: 1.0, plain: true });
  } } catch (e) {}
  if (g.cls === 'barbarian') {
    if (d > g.range + 0.4) return null;
    if (fx) { /* v170(#70417): 기본 공격 — 불기둥/큰 별 폭발 없이 작은 소프트 불티 3개만 */ fx.burst(bx, 1.4, bz, { color: 0xffb07a, count: 3, speed: 1.6, up: 1.2, size: 0.12, life: 0.28 }); }
    const B = G.boss; if (B) { const push = 0.9; const pushL = Math.hypot(B.x - px, B.z - pz) || 1; const nx = Math.min(Math.hypot(B.x, B.z), Math.hypot(B.x, B.z) + push) / Math.hypot(B.x, B.z); B.x = B.x + (B.x - px) / pushL * push; B.z = B.z + (B.z - pz) / pushL * push; }
    return { dmg: g.atk, cd: g.cd, text: '회전 베기!' };
  }
  if (g.cls === 'mage' && !_bare) {
    if (d > g.range) return null;
    if (fx) { fx.burst(bx, 1.5, bz, { color: 0xb08cff, count: 14, speed: 2.8, up: 2.2, size: 0.32, life: 0.5, tex: 'star_06' }); if (D.V143VFX) D.V143VFX.impact(G.scene, 'fire', bx, bz, { color: 0xb08cff, h: 2.8, r: 0.95, pal: 'void_violet' }); }
    for (let i = 0; i < 6; i++) { const t = i / 6; fx && fx.burst(px + (bx - px) * t, 1.1, pz + (bz - pz) * t, { color: 0xd0b8ff, count: 2, speed: 0.4, up: 0.3, size: 0.24, life: 0.4, tex: 'magic_01' }); }
    return { dmg: g.atk + 1, cd: g.cd, text: '마법탄!' };
  }
  if (g.cls === 'rogue') {
    if (d > g.range + 0.3) return null;
    const heavy = state.combo % 4 === 0;
    if (heavy) { G.player.x = bx - Math.sin(ang) * 1.6; G.player.z = bz - Math.cos(ang) * 1.6; if (fx) { if (D.V143VFX) D.V143VFX.impact(G.scene, 'crack', bx, bz, { color: 0x8ce690, r: 1.6, pal: 'impact_amber' }); fx.burst(px, 1.0, pz, { color: 0x8ce690, count: 10, speed: 2.8, up: 1.8, size: 0.28, life: 0.4, tex: 'star_08' }); } }
    if (fx && !heavy) fx.burst(bx, 1.3, bz, { color: 0x8ce690, count: 6, speed: 2.2, up: 1.6, size: 0.24, life: 0.32, tex: 'star_08' });
    return { dmg: heavy ? Math.round(g.atk * 2.4) : g.atk, cd: g.cd, text: heavy ? '대시 강타!' : '' };
  }
  if (g.cls === 'ranger' && !_bare) {
    if (d > g.range) return null;
    for (let i = 0; i < 5; i++) { const t = i / 5; fx && fx.burst(px + (bx - px) * t, 1.15, pz + (bz - pz) * t, { color: 0x7fe0c0, count: 1, speed: 0.3, up: 0.2, size: 0.24, life: 0.35, tex: 'star_06' }); }
    fx && fx.burst(bx, 1.4, bz, { color: 0x7fe0c0, count: 8, speed: 2.2, up: 1.6, size: 0.26, life: 0.36 });
    // 백스텝
    G.player.x -= Math.sin(ang) * 0.55; G.player.z -= Math.cos(ang) * 0.55;
    return { dmg: g.atk, cd: g.cd, text: '화살!' };
  }
  // knight — v114: 3연타 (가로 → 올려 → 회전 강타 피니시)
  if (d > g.range + 0.4) return null;
  const kstep = ((Math.max(1, state.combo || 1)) - 1) % 3; const fin3 = kstep === 2; const second = kstep === 1;
  const _kcols = [0xbfe0ff, 0xffd28a, 0xff9a6a];
  if (fx) { fx.burst(bx, 1.35, bz, { color: _kcols[kstep], count: fin3 ? 18 : second ? 12 : 8, speed: fin3 ? 3.4 : second ? 2.8 : 2.2, up: 1.8, size: 0.28, life: 0.4, tex: 'star_08' }); if (kstep > 0 && D.V143VFX) { if (fin3) D.V143VFX.impact(G.scene, 'crack', bx, bz, { color: _kcols[kstep], r: 1.9, pal: 'impact_amber' }); else D.V143VFX.sparks(G.scene, bx, 1.3, bz, { count: 10, color: _kcols[kstep], dirX: Math.sin(ang), dirZ: Math.cos(ang), up: 2.2 }); } }
  if (fin3) { try { if (G.hero) _startShake(G.hero, 0.24, 0.13); } catch (e) {} try { _lpVfx(G.scene, bx, 1.05, bz, g.cls, true); } catch (e) {} try { _hapticsPlay('crit'); } catch (e) {} }
  else { try { _hapticsPlay('hit'); } catch (e) {} }
  return { dmg: fin3 ? Math.round(g.atk * 1.6) : second ? Math.round(g.atk * 1.2) : g.atk, cd: g.cd, text: fin3 ? '3연타 강타!' : second ? '2연격!' : '' };
};


/* ================================================================ v9.2: 필드 액션(콤보 · 스킬 · 회피) & 반응 */
function _heroFloat(text, col, opt){
  try { if (D.UI && D.UI.floatTextWorld && W.field && W.field.cam) { const p = W.field.player; D.UI.floatTextWorld(text, p.x, 2.05, p.z, col || '#fff3c4', W.field.cam, opt); } } catch (e) {}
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

/* ================================================================ v10.8: 콤보 배지 + 소프트 오토에임 (#41579/#45668) */
function _ensureComboBadge(){
  if (window._v108ComboEl) return window._v108ComboEl;
  try {
    if (!document.getElementById('v108ComboCss')) {
      const st = document.createElement('style'); st.id = 'v108ComboCss';
      /* v142: 콤보 배지도 팝업과 같은 웜톤 스티커(#FCD34D→#FB7185 · 외과선 #5A4634 · 그림자 #4A3728) + 크기 위계(보통 28 / 피니셔 32) 로 통일 — 플로팅 숫자(16~24)보다 한 단계 위 */
      st.textContent = '@keyframes v108ComboPop{0%{opacity:0;transform:translate(-50%,-50%) scale(.45) rotate(-8deg)}18%{opacity:1;transform:translate(-50%,-50%) scale(1.22) rotate(3deg)}34%{transform:translate(-50%,-50%) scale(1) rotate(0)}78%{opacity:1;transform:translate(-50%,-50%) scale(1.04)}100%{opacity:0;transform:translate(-50%,-64%) scale(.92)}}#v108ComboBadge{position:fixed;left:50%;top:25%;z-index:88;pointer-events:none;opacity:0;font-family:\'Jalnan\',sans-serif;font-weight:800;font-size:28px;line-height:1;letter-spacing:-.02em;color:#FCD34D;text-align:center;white-space:nowrap;-webkit-text-stroke:4px #5A4634;paint-order:stroke fill;text-shadow:0 3px 0 #4A3728,0 0 14px rgba(252,211,77,.55)}#v108ComboBadge.fin{color:#FB7185;font-size:32px;text-shadow:0 3px 0 #4A3728,0 0 18px rgba(251,113,133,.7)}#v108ComboBadge .fin2{display:block;font-size:.62em;color:#FFF8EC;margin-top:4px} #v108ComboBadge.go{animation:v108ComboPop .82s cubic-bezier(.2,.9,.3,1.15) forwards}';
      document.head.appendChild(st);
    }
    const el = document.createElement('div'); el.id = 'v108ComboBadge'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); window._v108ComboEl = el; return el;
  } catch (e) { return null; }
}
W.showComboBadge = function(hitN, finisher){
  /* v161 병렬 1 — #44182: 중앙 '3 HIT! / FINISH!' 거대 2D 스티커 제거.
     스타일/API 는 호환 유지하되 화면에는 띄우지 않는다(무해 no-op). */
  window._v108LastComboBadge = { hit: hitN | 0, finisher: !!finisher, text: '', disabled: true, at: Date.now() };
  return false;
};
/* ================================================================ v44(?v=44): Sticky Target Lock (#47938)
   한 번 공격·타격한 적은 ① 죽거나 ② 사거리 6.5m 밖으로 벗어나거나 ③ 사용자가 조이스틱을 다른 방향으로
   강하게 밀어 그 방향의 적을 직접 공격하기 전까지 시선·타깃을 절대 빼앗기지 않는다.
   피격·넉백·원거리 마법 피격은 p.facing 을 덮어쓰지 못한다. */
W.TARGET_LOCK_RANGE = 6.5;
W.TARGET_SWITCH_PUSH = 0.72;   /* 조이스틱을 이 세기 이상 밀고 그 방향 4.5m 안에 다른 적이 있을 때만 갈아탄다 */
W._lockHolder = function(mode){ return mode === 'field' ? (W.field || null) : mode === 'dungeon' ? (W.dungeon || null) : null; };
W._lockValid = function(mode, ref, p){
  if (!ref || !p) return false;
  const d = Math.hypot(ref.x - p.x, ref.z - p.z);
  if (!(d <= (W.TARGET_LOCK_RANGE || 6.5))) return false;
  if (mode === 'field') return !!(ref.active && !ref.dying && !(ref.hp <= 0) && ref.m && ref.m.group && ref.m.group.visible !== false);
  if (mode === 'dungeon') {
    if (!ref.alive || (ref.hp != null && ref.hp <= 0)) return false;
    if (ref.group && ref.group.visible === false) return false;
    const G = W.dungeon; if (G && ref === G.boss) return ref.state !== 'sleep';
    return true;
  }
  return false;
};
W.lockTarget = function(mode, ref){
  if (!ref) return null;
  const holder = W._lockHolder(mode); if (!holder) return null;
  const rec = { ref: ref, at: performance.now(), kind: mode === 'dungeon' && ref === holder.boss ? 'boss' : 'mob' };
  holder.lockedTarget = rec; return rec;
};
W.clearTargetLock = function(mode){ const holder = W._lockHolder(mode); if (holder) holder.lockedTarget = null; };
W.getLockedTarget = function(mode){
  const holder = W._lockHolder(mode); const p = holder && holder.player; const rec = holder && holder.lockedTarget;
  if (!rec || !rec.ref) return null;
  if (!W._lockValid(mode, rec.ref, p)) { holder.lockedTarget = null; return null; }
  return rec.ref;
};
/* 조이스틱을 강하게 민 방향(월드 기준)에 다른 적이 있으면 그 적에게 갈아탄다 — 직접 공격 의사 표시 */
W._lockSwitchCandidate = function(mode, p, locked, ix, iz, mag, yaw){
  if (!(mag > (W.TARGET_SWITCH_PUSH || 0.72))) return null;
  const cy = Math.cos(yaw || 0), sy = Math.sin(yaw || 0);
  const hx = ix * cy + iz * sy, hz = -ix * sy + iz * cy; const hl = Math.hypot(hx, hz) || 1; const nx = hx / hl, nz = hz / hl;
  let best = null, bd = 1e9;
  const consider = (o) => {
    if (!o || o === locked) return;
    const dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz);
    if (!(d > 0.05) || d > 4.5) return;
    if ((dx * nx + dz * nz) / d < 0.5) return;
    if (d < bd) { bd = d; best = o; }
  };
  if (mode === 'field') {
    const pool = (W.wildV93 && W.wildV93.pool) || [];
    for (const M of pool) { if (!M || !M.active || M.dying || !M.m || !M.m.group || M.m.group.visible === false || (M.hp != null && M.hp <= 0)) continue; consider(M); }
  } else if (mode === 'dungeon' && W.dungeon) {
    const G = W.dungeon;
    for (const m of (G.mobs || [])) { if (!m.alive || (m.hp != null && m.hp <= 0) || (m.group && m.group.visible === false)) continue; consider(m); }
    const B = G.boss; if (B && B.alive && B.state !== 'sleep' && !(B.group && B.group.visible === false)) consider(B);
  }
  return best;
};
W._applyAim = function(mode, p, ref, d, extra){
  const a = Math.atan2(ref.x - p.x, ref.z - p.z);
  p.facing = a;
  const holder = W._lockHolder(mode);
  if (holder && holder.hero && holder.hero.group) holder.hero.group.rotation.y = a;
  const best = Object.assign({ x: ref.x, z: ref.z, d: d, kind: 'mob', angle: +a.toFixed(3), locked: !!(extra && extra.locked), target: ref }, extra || {});
  if (holder) holder.autoAim = Object.assign({ angle: best.angle, d: +d.toFixed(2), near: d <= 3.5, mode: d <= 3.5 ? '360' : 'cone110', locked: best.locked, at: performance.now() }, extra || {});
  return best;
};
/* v52(?v=54): 조이스틱 방향 우선 조준 — 이동 입력이 있으면(at>0.15) 그 방향이 최우선(오토에임·록온 무시) */
W.joyAim = function(mode){
  try {
    if (mode === 'field') {
      const Fd = W.field; if (!Fd || !Fd.player) return null;
      const li = Fd.lastInput || { x: 0, z: 0 }; const raw = Math.hypot(li.x || 0, li.z || 0);
      if (!(raw > 0.15)) return null;
      let ix = li.x || 0, iz = li.z || 0; const l = Math.hypot(ix, iz) || 1; ix /= l; iz /= l;
      const yaw = Fd.camYaw || 0, cy = Math.cos(yaw), sy = Math.sin(yaw);
      const wx = ix * cy + iz * sy, wz = -ix * sy + iz * cy;
      return { x: wx, z: wz, mag: Math.min(1, raw), angle: Math.atan2(wx, wz) };
    }
    if (mode === 'dungeon') {
      const G = W.dungeon; if (!G || !G.player) return null;
      const ix = G._inX || 0, iz = G._inZ || 0; const raw = Math.hypot(ix, iz);
      if (!(raw > 0.15)) return null; const l = raw || 1;
      return { x: ix / l, z: iz / l, mag: Math.min(1, raw), angle: Math.atan2(ix, iz) };
    }
  } catch (e) {}
  return null;
};
W.faceNearestEnemy = function(maxDist){
  const md = maxDist || 5.5; let best = null, bd = 1e9;
  /* v52: 조이스틱을 밀고 있으면 조이스틱 방향으로 공격 — 자동 타깃 록온이 시선을 강제로 돌리지 않는다 */
  try {
    const _mode0 = (D.app && D.app.mode) || '';
    const _ja = W.joyAim(_mode0);
    if (_ja) {
      try { W.clearTargetLock(_mode0); } catch (e) {}
      const holder = W._lockHolder ? W._lockHolder(_mode0) : null; const p0 = holder && holder.player;
      if (p0) {
        p0.facing = _ja.angle;
        if (holder.hero && holder.hero.group) holder.hero.group.rotation.y = _ja.angle;
        holder.autoAim = { angle: +_ja.angle.toFixed(3), d: 0, near: false, mode: 'joystick', locked: false, joystick: true, at: performance.now() };
        return { x: p0.x + _ja.x * 2.4, z: p0.z + _ja.z * 2.4, d: 0, kind: 'joystick', angle: +_ja.angle.toFixed(3), locked: false, joystick: true };
      }
    }
  } catch (e) {}
  /* v44(?v=44): 필드 공격 방향 완치 — 예전 ±70° 콘은 적이 조금만 옆/뒤에 있어도 null 을 돌려줘 '허공/엉뚱한 방향'을 때렸다.
     새 룰: 근거리 3.5m 이내는 360° 전방위(가장 가까운 살아있는 적) · 3.5~5.5m 원거리는 전방 ±110° 부채꼴만.
     (등 뒤 멀리 있는 적에게 180° 급회전하지 않으면서, 옆·뒤 근접 적은 정확히 바라보고 때린다)
     + v44 Sticky Target Lock: 락된 적이 살아 있고 6.5m 안에 있으면 무조건 그 적을 바라본다 (#47938) */
  const NEAR_R = 3.5;
  const COS_FAR = Math.cos(110 * Math.PI / 180); /* ≈ -0.342 */
  const inReach = (p, dx, dz, d) => (d <= NEAR_R) || ((dx * Math.sin(p.facing) + dz * Math.cos(p.facing)) / d >= COS_FAR);
  try {
    const mode = (D.app && D.app.mode) || '';
    if (mode === 'field' && W.field && W.field.player) {
      const Fd = W.field; const p = Fd.player; const pool = (W.wildV93 && W.wildV93.pool) || [];
      const locked = W.getLockedTarget('field');
      if (locked) {
        const li = Fd.lastInput || { x: 0, z: 0, mag: 0 };
        const sw = W._lockSwitchCandidate('field', p, locked, li.x || 0, li.z || 0, li.mag || Math.hypot(li.x || 0, li.z || 0), Fd.camYaw || 0);
        const tgt = sw || locked;
        if (sw) W.lockTarget('field', sw);
        return W._applyAim('field', p, tgt, Math.hypot(tgt.x - p.x, tgt.z - p.z), { locked: true, switched: !!sw });
      }
      for (const M of pool) { if (!M || !M.active || M.dying || !M.m || !M.m.group || M.m.group.visible === false || (M.hp != null && M.hp <= 0)) continue; const dx = M.x - p.x, dz = M.z - p.z; const d = Math.hypot(dx, dz); if (!(d > 0.05) || d > md || d >= bd || !inReach(p, dx, dz, d)) continue; bd = d; best = M; }
      if (best) { W.lockTarget('field', best); return W._applyAim('field', p, best, bd, { locked: false, newlyLocked: true }); }
    } else if (mode === 'dungeon' && W.dungeon && W.dungeon.player) {
      const G = W.dungeon; const p = G.player;
      const locked = W.getLockedTarget('dungeon');
      if (locked) {
        const ix = G._inX || 0, iz = G._inZ || 0;
        const sw = W._lockSwitchCandidate('dungeon', p, locked, ix, iz, Math.hypot(ix, iz), G.camYaw || 0);
        const tgt = sw || locked;
        if (sw) W.lockTarget('dungeon', sw);
        return W._applyAim('dungeon', p, tgt, Math.hypot(tgt.x - p.x, tgt.z - p.z), { locked: true, switched: !!sw });
      }
      for (const m of (G.mobs || [])) { if (!m.alive || (m.hp != null && m.hp <= 0) || (m.group && m.group.visible === false)) continue; const dx = m.x - p.x, dz = m.z - p.z; const d = Math.hypot(dx, dz); if (!(d > 0.05) || d > md || d >= bd || !inReach(p, dx, dz, d)) continue; bd = d; best = m; }
      const B = G.boss; if (B && B.alive && B.state !== 'sleep' && !(B.group && B.group.visible === false)) { const dx = B.x - p.x, dz = B.z - p.z; const d = Math.hypot(dx, dz); if (d > 0.05 && d <= md && d < bd && inReach(p, dx, dz, d)) { bd = d; best = B; } }
      if (best) { W.lockTarget('dungeon', best); return W._applyAim('dungeon', p, best, bd, { locked: false, newlyLocked: true }); }
    }
  } catch (e) {}
  return null;
};

/* 필드 공격: 클래스별 3~4타 콤보 체인 + 무기 스윙 아크 + 히트스톱 + 넉백/불꽃 + 데미지 숫자 + 감정표현 */
function _heroFieldCommit(Fd, h, g, p){
  const now = performance.now(); const fx = Fd.fx;
  /* v69(#50299): 무기 해제(맨손) — 원거리 클래스도 근접 주먹 타격 */
  const unarmed = g.weaponOn === false; const reach = unarmed ? Math.min(g.range || 2.2, 2.2) : (g.range || 2.6);
  const inCombo = (Fd.comboT > 0) && (now - (Fd.lastAtkAt || 0) < 950);
  // v9.5 (#40234): 유령 콤보 버그 수정 — 사거리 안에 '실제로 살아있는 몬스터'가 있을 때만 콤보·데미지 팝·히트스톱!
  const _pool = (W.wildV93 && W.wildV93.pool) || []; let _hitAny = null;
  for (const M of _pool) { if (!M.active || M.dying || !M.m) continue; const _dx = M.x - p.x, _dz = M.z - p.z, _d = Math.hypot(_dx, _dz); const _reach = reach + 1.2 + (M.boss ? 1.2 : 0); if (_d > _reach) continue; if (_d > 0.9) { const _dot = (_dx * Math.sin(p.facing) + _dz * Math.cos(p.facing)) / _d; if (_dot < 0.15) continue; } _hitAny = M; break; }
  const _prevCombo = Fd.combo || 0, _prevComboT = Fd.comboT || 0, _prevAtkAt = Fd.lastAtkAt || 0;
  Fd.combo = inCombo ? ((Fd.combo || 0) % 3 + 1) : 1;
  Fd.comboT = 1.05; Fd.lastAtkAt = now; Fd.atkCount = (Fd.atkCount || 0) + 1;
  if (!_hitAny) { Fd.combo = _prevCombo; Fd.comboT = _prevComboT; Fd.lastAtkAt = _prevAtkAt; Fd.atkCount = Math.max(0, Fd.atkCount - 1); }
  /* v114: 전 클래스 공통 3연타 콤보(1 가로 → 2 올려/찌르기 → 3 회전/점프 강타 피니시) */
  const chainMax = 3;
  const finisher = Fd.combo >= chainMax;
  const fx0 = p.x + Math.sin(p.facing) * 1.15, fz0 = p.z + Math.cos(p.facing) * 1.15;
  const isRanged = !unarmed && (g.cls === 'mage' || g.cls === 'ranger');
  const col = g.cls === 'mage' ? 0xb08cff : g.cls === 'ranger' ? 0x7fe0c0 : g.cls === 'barbarian' ? 0xff9a7a : g.cls === 'rogue' ? 0x8ce690 : 0xbfe0ff;
  /* v69(#50299): 맨손 — 검기/마법진 대신 주먹 임팩트만 */
  if (unarmed) {
    /* v168: 맨손 주먹 임팩트 — 2D Sakuga.hit 제거 → 3D LowPolyVFX 불티 + 3D 불꽃 파편 */
    try { if (Fd.scene) { const _dx = Math.sin(p.facing), _dz = Math.cos(p.facing); const _hx = _hitAny ? _hitAny.x : p.x + _dx * Math.min(1.4, reach * 0.72), _hz = _hitAny ? _hitAny.z : p.z + _dz * Math.min(1.4, reach * 0.72); _heroSak3D(Fd.scene, 'hit_spark_light', { x: _hx, y: 1.18, z: _hz, pal: 'impact_amber', size: 1.0, plain: true }); if (fx && _hitAny) { if (D.V143VFX) D.V143VFX.sparks(Fd.scene, _hx, 1.2, _hz, { count: 3, color: 0xffe4a0, dirX: _dx, dirZ: _dz, up: 1.4 }); } } } catch (e) {}
  } else try { if (Fd.scene) {
    /* v168: 기본 공격 검기 2D Sakuga.play → 3D LowPolyVFX 초승달 리본(_heroSak3D · 플레이어 방향 dir) */
    const _pal = (D.Sakuga && D.Sakuga.palForClass) ? D.Sakuga.palForClass(g.cls) : 'azure_steel'; const _dx = Math.sin(p.facing), _dz = Math.cos(p.facing);
    const _stp = (Math.max(1, Fd.combo) - 1) % 3;
    const _kind = isRanged ? (g.cls === 'mage' ? 'slash_rising' : 'thrust_pierce') : (g.cls === 'knight' ? ['slash_horizontal', 'slash_rising', 'slash_spin'][_stp] : g.cls === 'barbarian' ? (finisher ? 'slash_spin' : 'slash_overhead') : g.cls === 'rogue' ? ['slash_cross', 'slash_horizontal', 'slash_rising'][_stp] : 'slash_horizontal');
    const _stpPal = g.cls === 'knight' ? ['azure_steel', 'impact_amber', 'crimson_fury'][_stp] : _pal;
    /* v170(#70417): 기본 공격 = 얇고 짧은 단일 베기 아크 1줄 + 작은 스파크만 (십자·강타 충격파 없음) */
    _heroSak3D(Fd.scene, _kind, { x: fx0 + _dx * (isRanged ? 1.1 : 0.25), y: 1.15, z: fz0 + _dz * (isRanged ? 1.1 : 0.25), pal: _stpPal, size: (g.range || 2.6) * (finisher ? 0.86 : [0.72, 0.76, 0.80][_stp]), dir: p.facing, plain: true });
    if (_hitAny) _heroSak3D(Fd.scene, 'hit_spark_light', { x: _hitAny.x, y: 1.05, z: _hitAny.z, pal: _pal, size: 1.0, plain: true });
  } } catch (e) {}
  if (fx && !unarmed) {
    /* v170(#70417): 기본 공격 잔광·별 폭발·균열 데칼 전부 폐지 — 작은 소프트 불티 2~3개만 */
    if (isRanged && h.nativeRig) {
      if (_hitAny) fx.burst(_hitAny.x, 1.0, _hitAny.z, { color: g.cls === 'mage' ? 0xc0a0ff : 0xffe8a4, count: 3, speed: 1.4, up: 1.0, size: 0.12, life: 0.26, tex: 'star_08' });
    } else if (isRanged) {
      fx.burst(fx0, 1.05, fz0, { color: col, count: 3, speed: 1.4, up: 1.0, size: 0.12, life: 0.28, tex: 'star_06' });
    } else if (h.nativeRig && h.kind === 'melee') {
      if (_hitAny) fx.burst(_hitAny.x, 1.05, _hitAny.z, { color: 0xffe2a1, count: 3, speed: 1.4, up: 1.0, size: 0.12, life: 0.26, tex: 'star_08' });
    } else {
      fx.burst(fx0, 1.05, fz0, { color: col, count: 3, speed: 1.5, up: 1.0, size: 0.12, life: 0.28, tex: 'star_08' });
    }
  }
  // 앞으로 돌진(스쿼시&스트레치) + 히트스톱 + 카메라 킥 — commit 프레임에 한꺼번에
  if(!isRanged){p.vx += Math.sin(p.facing) * (finisher ? 2.6 : 1.5); p.vz += Math.cos(p.facing) * (finisher ? 2.6 : 1.5);}
  if (finisher && _hitAny) { try { _heroFinisherFieldJuice(Fd, h, p, g, _hitAny, false); } catch (e) {} }
  /* v151(#66734): 타수별 명확한 타격 감속 — 1타 45ms · 2타 60ms · 3타(피니셔) 100ms */
  if (_hitAny) Fd.hitstop = Math.max(Fd.hitstop || 0, finisher ? COMBO_HITSTOP[3] : ((Fd.combo === 2) ? COMBO_HITSTOP[2] : COMBO_HITSTOP[1]));
  /* v142: 적중 순간 짧은 섬광 + 모션 루트 스케일 펀치(피니셔·스킬일수록 묵직) */
  if (_hitAny) {
    /* v170(#70417): 기본 공격 화면 섬광 0 (스킬·ULT 전용) — 아주 약한 펀치감만 */
    try { h._hitPunch = Math.max(h._hitPunch || 0, finisher ? 0.08 : 0.045); h._hitPunchT = 0.10; } catch (e) {}
  }
  Fd.kick = Math.max(Fd.kick || 0, finisher ? 0.16 : 0.10); Fd.kickX = Math.sin(p.facing) * 0.14; Fd.kickZ = Math.cos(p.facing) * 0.14; Fd.kickDir = Fd.kickX >= 0 ? 1 : -1;
  Fd.heroSquash = h.nativeRig ? 0 : finisher ? 0.55 : 0.32; Fd.heroSquashDir = 1;
  const dmg = Math.round(g.atk * (finisher ? 1.6 : 1) * (0.9 + Math.random() * 0.2));
  /* v9.9: 부술 수 있는 바위도 공격 대상 — 사거리 + 바라보는 부채꼴 안이면 타격 (hp 3) */
  let _rockRes = null;
  if (Fd.rocks && Fd.rocks.length && W.hitRock) {
    let _rock = null; const _rr = reach + 1.0;
    for (const rk of Fd.rocks) { if (!rk.alive) continue; const ddx = rk.x - p.x, ddz = rk.z - p.z; const dd = Math.hypot(ddx, ddz); if (dd > _rr + rk.r) continue; if (dd > 0.9) { const dot = (ddx * Math.sin(p.facing) + ddz * Math.cos(p.facing)) / dd; if (dot < 0.3) continue; } _rock = rk; break; }
    if (_rock) { try { _rockRes = W.hitRock(_rock, dmg); } catch (e) { _rockRes = null; } }
  }
  if (_hitAny) {
    _heroFloat(String(dmg), finisher ? '#FFE066' : '#FFFFFF', { crit: finisher, dur: finisher ? 0.9 : 0.6 }); /* v183 (#44722): 별표 제거 — 피니셔는 crit 골드 위계 */
    /* v161(#44182): '콤보 N!' 거대 2D 스티커 제거 — 작은 데미지 숫자만 남긴다 */
  } else if (_rockRes) {
    _heroFloat(_rockRes.broke ? '바위 쾅!' : ('돌 ' + (_rockRes.hp != null ? _rockRes.hp : 1) + '/3'), '#d8e0ea');
  }
  if (_rockRes) { Fd.hitstop = Math.max(Fd.hitstop || 0, _rockRes.broke ? 0.05 : 0.02); _haptic(_rockRes.broke ? 18 : 8); }
  try { Sfx && Sfx.unlock && Sfx.unlock(); Sfx && Sfx.whoosh && Sfx.whoosh(finisher ? 2 : 0, _audioWeapon(h)); if (_hitAny) Sfx && Sfx.hit && Sfx.hit(!!finisher, finisher ? 2 : 0, 'flesh', Fd.combo, _audioWeapon(h)); } catch (e) {}
  _hapticsPlay(_hitAny ? (finisher ? 'crit' : 'hit') : 'tap');
  const xp = D.addHeroXp(finisher ? 3 : 1);
  /* v161(#44182): 'N HIT! / FINISH!' 콤보 배지 스티커 제거 */
  if (xp.ups > 0 && D.UI && D.UI.toast) { D.UI.toast('모험가 레벨 업! Lv.' + xp.lvl + ' — 무기가 더 빛나요!', 'good'); W.heroReact('levelup'); try { Sfx && Sfx.levelup && Sfx.levelup(); } catch (e) {} }
  Fd.lastCommitAt = performance.now(); Fd.lastCommitHit = !!_hitAny; Fd.lastCommitDmg = dmg; Fd.lastCommitFin = finisher;
  return { ok: true, combo: Fd.combo, finisher, dmg, xp, hit: !!_hitAny };
}

// Field-native action: one cast context; hit effects & rewards only from actual resolution.
function starterFieldAction(Fd,h,g,skill){
  if(h._atkT>0)return {ok:false,reason:'attack_busy'};
  const p=Fd.player,now=performance.now(),seen=new Set(),scope={g,skill,seen};
  /* v161(#44182): 공격 이펙트가 허공으로 밀리던 원인 — 조이스틱 방향(joyAim)이 근접 사거리 안의 적보다 우선해
     모델·검기가 적 반대편으로 향했다. 근접 사거리 안에 살아있는 적이 있으면 그 적을 먼저 바라본다. */
  let _aim = null;
  try {
    const _reachAim = (g.weaponOn === false ? Math.min(g.range || 2.2, 2.2) : (g.range || 2.6)) + 0.7;
    const _poolA = (W.wildV93 && W.wildV93.pool) || []; let _near = null, _nd = 1e9;
    for (const M of _poolA) { if (!M || !M.active || M.dying || !M.m || !M.m.group || M.m.group.visible === false || (M.hp != null && M.hp <= 0)) continue; const _d = Math.hypot(M.x - p.x, M.z - p.z); if (_d > 0.05 && _d <= _reachAim && _d < _nd) { _nd = _d; _near = M; } }
    if (_near && W._applyAim) { _aim = W._applyAim('field', p, _near, _nd, { locked: true, meleeSnap: true }); if (W.lockTarget) W.lockTarget('field', _near); }
  } catch (e) {}
  /* v10.8(#41579): 소프트 오토에임 — 5.5m 내 가장 가까운 적 방향으로 스윙 전에 자동 회전 */
  if (!_aim) _aim = W.faceNearestEnemy ? W.faceNearestEnemy(5.5) : null;
  /* v114: 기사도 3연타 — 적중 콤보 체인 3단계(가로 → 올려 → 회전 강타)로 통일 */
  const _swMax=3;
  const chain=Fd.comboT>0&&now-(Fd.lastAtkAt||0)<950?((Fd.combo||0)%_swMax+1):1;
  /* v10.8.1(?v=39): 시각 스윙 단계(_swingStep)는 적중 여부와 무관하게 1→2→3→4 순환 — 허공·빗나감에도 연타 모션 재생. 실제 콤보(Fd.combo)·피니셔 1.6×·배지·XP 는 기존처럼 적중 때만 */
  const swing=(Fd._swingStep&&(now-(Fd._swingStepAt||0)<1200))?((Fd._swingStep%_swMax)+1):1;
  if(!skill){Fd._swingStep=swing;Fd._swingStepAt=now;}
  const fin=!skill&&chain>=_swMax;
  /* v52: 공격 모션 단계 — 콤보가 이어지면(chain>1) 적중 콤보를, 허공이면 스윙 단계를 따라 1→2→3→4 모션이 매번 달라진다 */
  const _cstep = skill ? chain : (chain > 1 ? chain : swing);
  scope.dmg=Math.round(g.atk*(skill?3.84:fin?1.6:1));
  let credited=false;
  /* v69(#50299): 맨손 — 궁수·마법사도 활/지팡이 시전 없이 근접 주먹 사거리 판정 */
  const unarmed = g.weaponOn === false;
  const reach = unarmed ? Math.min(g.range || 2.2, 2.2) : (g.range || 2.6);
  const active=()=>D.app?.mode==='field'&&W.field===Fd&&Fd.hero===h;
  function impact(shape){
    if(!active())return null;
    const hit=W.resolveStarterImpact?.(scope,shape);if(!hit?.count)return null;
    /* v161(#44182): 좌표 오차 수정 — 실제 적중 대상(hit.contact)의 월드 좌표를 기준으로
       모델 방향·검기·불티를 모두 정렬한다. 허공(p + facing)이 아니라 타격 대상 위에 이펙트가 터진다. */
    const _cp0 = hit.contact || {};
    const _ct = _hitAnchor(p.x, p.z, p.facing, _cp0);
    const _ctX = _ct.x, _ctZ = _ct.z;
    if (_ct.snapped) { p.facing = _ct.angle; try { h.group.rotation.y = _ct.angle; } catch (e) {} }
    if(!credited){credited=true;Fd.combo=skill?Fd.combo:chain;Fd.comboT=1.05;Fd.lastAtkAt=performance.now();
      /* v161(#44182): 'N HIT! / FINISH!' 배지 · '콤보 N!' 스티커 제거 — 작은 데미지 숫자(wild hitMob floatAt)만 남김 */
      const xp=D.addHeroXp(skill?6:fin?3:1);if(xp.ups>0)D.UI?.toast?.('모험가 레벨 업! Lv.'+xp.lvl,'good');}
    if (unarmed) {
      /* v69(#50299): 맨손 — 검기/마법진 없이 주먹 임팩트 스파크 · v161: 평면 별 버스트(star_08) → LowPolyVFX 3D 불티 */
      try { if (D.V143VFX) D.V143VFX.sparks(Fd.scene, _ctX, 1.2, _ctZ, { count: skill ? Math.max(4, Math.round(16 * (W._vfxLevelScale ? W._vfxLevelScale() : 1))) : 3, color: 0xffe4a0, dirX: Math.sin(p.facing), dirZ: Math.cos(p.facing), up: skill ? 2.0 : 1.3 }); } catch (e) {}
    } else try { if (Fd.scene) {
      /* v168: 필드 기본 공격 3연타·스킬의 2D Sakuga 플립북 → 3D LowPolyVFX 초승달 리본·스파크·충격파(전부 3D) */
      const _pal = (D.Sakuga && D.Sakuga.palForClass) ? D.Sakuga.palForClass(g.cls) : 'azure_steel';
      const _melee = g.cls === 'knight' || g.cls === 'barbarian' || g.cls === 'rogue';
      if (_melee) {
        const _k = skill ? (g.cls === 'knight' ? 'slash_spin' : 'slash_cross') : (g.cls === 'knight' ? ['slash_horizontal', 'slash_rising', 'slash_spin'][(Math.max(1, _cstep) - 1) % 3] : g.cls === 'barbarian' ? (fin ? 'slash_spin' : 'slash_overhead') : g.cls === 'rogue' ? ['slash_cross', 'slash_horizontal', 'slash_rising'][(Math.max(1, _cstep) - 1) % 3] : 'slash_cross');
        /* v114: 3연타 단계마다 다른 검기 + 색 팔레트 + 커지는 스케일 (가로=파랑 → 올려=호박 → 회전 강타=진홍) */
        const _step = skill ? 0 : ((Math.max(1, _cstep) - 1) % 3);
        const _stepPal = g.cls === 'knight' && !skill ? ['azure_steel', 'impact_amber', 'crimson_fury'][_step] : _pal;
        const _stepSize = (skill ? Math.max(g.range, 4.0) * 1.2 : (g.range || 2.6) * [0.78, 0.9, 1.12][_step]);
        /* v161(#44182): 검기 위치 = 적중 대상 좌표 · v168: dir = 플레이어가 보는 방향(p.facing) */
        /* v170(#70417): 기본 공격(1·2·3타)은 담백한 단일 얇은 아크 + 작은 스파크 2~3만 · 화려한 연출은 MP 스킬에서만(레벨 비례) */
        _heroSak3D(Fd.scene, _k, { x: _ctX, y: 1.15, z: _ctZ, pal: _stepPal, size: _stepSize, dir: p.facing, plain: !skill });
        if (skill) _heroSak3D(Fd.scene, 'ground_slam', { x: _ctX, y: 0.9, z: _ctZ, pal: 'impact_amber', size: 4.6, dir: p.facing });
      } else if (skill) _heroSak3D(Fd.scene, g.cls === 'mage' ? 'charge_aura' : 'thrust_pierce', { x: _ctX, y: 1.2, z: _ctZ, pal: _pal, size: g.cls === 'mage' ? 3.6 : 3.2, dir: p.facing });
      /* v161(#44182): 평면 별 히트 플래시(Sakuga.hit 스프라이트) 제거 → LowPolyVFX 3D 불티가 타격점에서 터진다 */
    } } catch (e) {}
    if (!skill) { try { _lpVfx(Fd.scene, _ctX, unarmed ? 1.15 : 1.05, _ctZ, g.cls, false, true); } catch (e) {} }
    Fd.hitstop=Math.max(Fd.hitstop||0,skill?.05:fin?.04:.022);
    /* v151(#66734): 타수별 명확한 타격 감속 — 1타 45ms · 2타 60ms · 3타 100ms · 스킬 105ms (기존 하한 위에 가산) */
    { const _hsHit = skill ? COMBO_HITSTOP.skill : (_cstep >= 3 ? COMBO_HITSTOP[3] : (_cstep === 2 ? COMBO_HITSTOP[2] : COMBO_HITSTOP[1])); Fd.hitstop=Math.max(Fd.hitstop||0,_hsHit); }
    /* v142: 적중 순간 짧은 섬광 + 모션 루트 스케일 펀치 */
    /* v170(#70417): 기본 공격은 화면 섬광 0 · 가벼운 펀치·흔들림만 / MP 스킬만 레벨 비례 섬광·충격파 */
    Fd.flashI=Math.max(Fd.flashI||0,skill?0.30*(W._vfxLevelScale?W._vfxLevelScale():1):0);
    try{h._hitPunch=Math.max(h._hitPunch||0,skill?0.16:fin?0.08:0.045);h._hitPunchT=0.10;}catch(e){}
    /* 기본 3타 피니시 = 적 넉백 바운스만 (그라운드 슬램·별 폭발·파동 없음) · 스킬 = 풀 타격감 */
    if (skill) { try { const _fxX = (hit.contact && hit.contact.x != null) ? hit.contact.x : p.x + Math.sin(p.facing) * 1.2, _fxZ = (hit.contact && hit.contact.z != null) ? hit.contact.z : p.z + Math.cos(p.facing) * 1.2; _heroFinisherFieldJuice(Fd, h, p, g, { x: _fxX, z: _fxZ }, true); } catch (e) {} }
    else if (fin) { try { _fieldKnockbackBounce(p, g.range, false); } catch (e) {} try { _startShake(h, 0.10, 0.05); } catch (e) {} }
    /* v80: 스킬 바닥 충격파 — 레벨 비례(44508) */
    if (skill) { try { const _lk = W._vfxLevelScale ? W._vfxLevelScale() : 1; const _rc = g.cls === 'mage' ? 0xb08cff : g.cls === 'ranger' ? 0x7fe0c0 : g.cls === 'barbarian' ? 0xff9a7a : g.cls === 'rogue' ? 0x8ce690 : 0xbfe0ff; if (Fd.fx) { const _rx = _ctX, _rz = _ctZ; if (D.V143VFX) { const _vpal = _v143Pal(g.cls); if (g.cls === 'mage' || g.cls === 'witch' || g.cls === 'druid') D.V143VFX.impact(Fd.scene, 'fire', _rx, _rz, { color: _rc, h: 3.8 * _lk, r: 1.2 * _lk, pal: _vpal }); else if (g.cls === 'paladin' || g.cls === 'cleric') { D.V143VFX.impact(Fd.scene, 'lightpillar', p.x, p.z, { color: 0xfff2c0 }); D.V143VFX.impact(Fd.scene, 'crack', _rx, _rz, { color: _rc, r: 2.3 * _lk, pal: _vpal }); } else D.V143VFX.impact(Fd.scene, 'crack', _rx, _rz, { color: _rc, r: 2.4 * _lk, pal: _vpal }); D.V143VFX.sparks(Fd.scene, _rx, 0.6, _rz, { count: Math.max(4, Math.round(14 * _lk)), color: _rc, up: 2.8 }); } try { var _LPs = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : null; if (_LPs && Fd.scene) { _LPs.attach(Fd.scene); _LPs.smoke({ x: _rx, y: 0.16, z: _rz }, { count: Math.max(2, Math.round(5 * _lk)), size: 0.34, power: 0.9, life: 0.8, spread: 0.34, levelK: _lk }); } } catch (e) {} } } catch (e) {} }
    Fd.kick=Math.max(Fd.kick||0,skill?.40:fin?.16:.10);Fd.kickX=Math.sin(p.facing)*.14;Fd.kickZ=Math.cos(p.facing)*.14;
    try{const _ga=window.GameAudio;if(_ga&&_ga.hit)_ga.hit(!!(skill||fin),skill?2:(fin?2:0),'flesh',chain,_audioWeapon(h));}catch(e){}_hapticsPlay(skill||fin?'crit':'hit');
    return hit.contact;
  }
  const onRelease=()=>{
    if(!active())return;
    try{if(g.cls==='mage'&&!unarmed)window.GameAudio?.spell?.();else window.GameAudio?.whoosh?.(skill?2:0,_audioWeapon(h));}catch(e){}
    if(g.cls==='knight'||unarmed){
      /* v69(#50299): 맨손이면 궁수·마법사도 근접 주먹 섹터 타격 */
      const a=h.group.rotation.y,dx=Math.sin(a),dz=Math.cos(a);
      if(skill&&g.cls==='knight'){Fd.dodgeT=.20;Fd.dodgeVX=dx*8;Fd.dodgeVZ=dz*8;if(D.V143VFX&&Fd.scene)D.V143VFX.impact(Fd.scene,'crack',p.x+dx*1.5,p.z+dz*1.5,{color:0xffdf9a,r:2.0,pal:'impact_amber'});}
      impact({kind:'sector',x:p.x,z:p.z,angle:a,range: unarmed ? (skill?3.4:reach) : (skill?4.0:reach), arc: (skill&&unarmed&&g.cls!=='knight') ? 1.3 : skill?1.05:1.0});
    }
  };
  const onStep=(a,b)=>impact({kind:'segment',a,b,radius:g.cls==='mage'?.58:.32,splash:g.cls==='mage'?1.25:0});
  const onLand=v=>impact({kind:'area',x:v.x,z:v.z,range:2.0});
  const action=h.attack({dur:skill?.65:Math.max(g.cd,.40),shield:skill&&g.cls==='knight',volley:skill&&g.cls==='ranger'&&!unarmed,meteor:skill&&g.cls==='mage'&&!unarmed,combo:skill?chain:_cstep,skill:skill,onRelease,onStep,onLand});
  if(skill){Fd.skillCd=W.FIELD_SKILL_CD;Fd.skillName=g.skill;_heroFloat(g.skill+'!','#ffe033',{ big: true, dur: 1.0 });}
  return {ok:true,pending:true,cls:g.cls,skill:skill?g.skill:null,commitMs:Math.round(action.release*1000),combo:chain,finisher:fin,swing:skill?null:swing,cd:skill?W.FIELD_SKILL_CD:g.cd,aim:_aim||null,motion:action.motion||null};
}

W.heroFieldAttack = function(){
  const Fd = W.field; const h = Fd && Fd.hero; if (!h || !D.app || D.app.mode !== 'field') return false;
  if(h.nativeRig&&W.resolveStarterImpact)return starterFieldAction(Fd,h,W.heroGear(),false);
  const now = performance.now();
  if(h.nativeRig && h._atkT>0)return {ok:false,reason:'attack_busy'};
  const g = W.heroGear(); const p = Fd.player;
  /* v10.8(#41579): 소프트 오토에임 */
  const _aim = W.faceNearestEnemy ? W.faceNearestEnemy(5.5) : null;
  const inCombo = (Fd.comboT > 0) && (now - (Fd.lastAtkAt || 0) < 950);
  const chainMax = 3; /* v114: 3연타 콤보 통일 */
  const planCombo = inCombo ? ((Fd.combo || 0) % chainMax + 1) : 1;
  const finisherPlan = planCombo >= chainMax;
  // ① 예비 스윙 모션을 입력 프레임에 즉시 시작
  const action=h.attack({ dur: finisherPlan ? 0.5 : 0.34, combo: planCombo, alt: g.hits > 1 ? (planCombo % 2 === 0) : (g.cls === 'barbarian' || g.cls === 'ranger' ? (planCombo % 2 === 0) : false) });
  Fd.atkCount = (Fd.atkCount || 0) + 1;
  // ② 0.12초 뒤 = 아크 검기 + 전진 + 적중 + 후속동작을 한 프레임에 커밋 (W.updateField가 dt로 처리)
  Fd._atkQueue = Fd._atkQueue || [];
  const delay=action?.release || .12;
  Fd._atkQueue.push({ t:delay, run:()=>{const r=_heroFieldCommit(Fd,h,g,p); if(W.commitWildStrike)r.hits=W.commitWildStrike(r);return r;} });
  if (Fd._atkQueue.length > 3) Fd._atkQueue.splice(0, Fd._atkQueue.length - 3);
  return { ok: true, pending: true, commitMs: Math.round(delay*1000), combo: planCombo, finisher: finisherPlan, dmg: 0, hit: false, xp: 0 };
};

// v9.5 (#40234): 던전 스트라이크 — 빗나간 스윙(return null)은 콤보를 올리지 않는다
(function(){ const _origStrike = W.heroDungeonStrike; if (_origStrike && !_origStrike._v95guard) { const wrapped = function(px, pz, bx, bz, state){ const c0 = state && state.combo || 0; const r = _origStrike(px, pz, bx, bz, state); if (!r && state) state.combo = c0; if (r && state) state.lastHitAt = performance.now(); return r; }; wrapped._v95guard = true; W.heroDungeonStrike = wrapped; } })();

/* 필드 스킬: 클래스마다 고유한 VFX · 쿨다운 6초 */
W.FIELD_SKILL_CD = 6.0;
W.heroFieldSkill = function(){
  const Fd = W.field; const h = Fd && Fd.hero; if (!h || !D.app || D.app.mode !== 'field') return { ok: false };
  if ((Fd.skillCd || 0) > 0) return { ok: false, reason: 'cd', cd: +Fd.skillCd.toFixed(2) };
  if(h.nativeRig&&W.resolveStarterImpact)return starterFieldAction(Fd,h,W.heroGear(),true);
  const g = W.heroGear(); const p = Fd.player; const fx = Fd.fx; const col = g.cls === 'mage' ? 0xb08cff : g.cls === 'ranger' ? 0x7fe0c0 : g.cls === 'barbarian' ? 0xff9a7a : g.cls === 'rogue' ? 0x8ce690 : 0xbfe0ff;
  Fd.skillCd = W.FIELD_SKILL_CD; Fd.skillShotT = 0.35; Fd.skillName = g.skill;
  /* v10.8(#41579): 스킬도 소프트 오토에임 */
  try { W.faceNearestEnemy && W.faceNearestEnemy(5.5); } catch (e) {}
  /* v168: 필드 스킬 2D Sakuga → 3D LowPolyVFX(회전 베기/X자/그라운드 슬램/차지 오라 3D) */
  if (g.weaponOn !== false) try { if (Fd.scene) {
    const _pal = g.cls === 'ranger' ? 'azure_steel' : ((D.Sakuga && D.Sakuga.palForClass) ? D.Sakuga.palForClass(g.cls) : 'azure_steel'); const _dx = Math.sin(p.facing), _dz = Math.cos(p.facing);
    if (g.cls === 'knight') { _heroSak3D(Fd.scene, 'slash_spin', { x: p.x + _dx * 1.6, y: 1.2, z: p.z + _dz * 1.6, pal: 'azure_steel', size: 5.2, dir: p.facing }); _heroSak3D(Fd.scene, 'slash_cross', { x: p.x + _dx * 2.0, y: 1.3, z: p.z + _dz * 2.0, pal: 'impact_amber', size: 4.4, dir: p.facing }); }
    else if (g.cls === 'barbarian') { _heroSak3D(Fd.scene, 'ground_slam', { x: p.x + _dx * 1.6, y: 1.0, z: p.z + _dz * 1.6, pal: 'crimson_fury', size: 6.0, dir: p.facing }); _heroSak3D(Fd.scene, 'slash_spin', { x: p.x + _dx * 1.2, y: 1.25, z: p.z + _dz * 1.2, pal: 'crimson_fury', size: 4.8, dir: p.facing }); }
    else if (g.cls === 'mage') { _heroSak3D(Fd.scene, 'charge_aura', { x: p.x, y: 1.2, z: p.z, pal: 'void_violet', size: 4.4 }); for (let k = 0; k < 3; k++) _heroSak3D(Fd.scene, 'slash_rising', { x: p.x + _dx * (2.2 + k * 2.0), y: 1.3, z: p.z + _dz * (2.2 + k * 2.0), pal: 'void_violet', size: 3.2, dir: p.facing }); }
    else if (g.cls === 'rogue') { _heroSak3D(Fd.scene, 'dash_burst', { x: p.x, y: 0.4, z: p.z, pal: 'stone_dust', size: 2.6 }); _heroSak3D(Fd.scene, 'slash_cross', { x: p.x + _dx * 3.2, y: 1.2, z: p.z + _dz * 3.2, pal: 'impact_amber', size: 4.0, dir: p.facing }); }
    else { for (let k = 0; k < 5; k++) _heroSak3D(Fd.scene, 'thrust_pierce', { x: p.x + _dx * (1.6 + k * 1.3), y: 1.2, z: p.z + _dz * (1.6 + k * 1.3), pal: 'azure_steel', size: 2.6, dir: p.facing }); }
  } } catch (e) {}
  const action=h.attack({dur:.65,skill:true}); h._atkT=action?.duration||.55;
  const fwdx = Math.sin(p.facing), fwdz = Math.cos(p.facing);
  if (g.cls === 'knight') {
    p.vx += fwdx * 9.5; p.vz += fwdz * 9.5; Fd.dodgeT = 0.24; Fd.dodgeVX = fwdx * 9.5; Fd.dodgeVZ = fwdz * 9.5;
    if (fx) { if (D.V143VFX) { D.V143VFX.impact(Fd.scene, 'crack', p.x + fwdx * 2.0, p.z + fwdz * 2.0, { color: 0xbfe0ff, r: 2.6, pal: 'azure_steel' }); D.V143VFX.impact(Fd.scene, 'lightpillar', p.x, p.z, { color: 0xdfeeff, h: 5.0 }); } fx.burst(p.x + fwdx * 2.0, 1.0, p.z + fwdz * 2.0, { color: 0xdfeeff, count: 26, speed: 3.6, up: 2.4, size: 0.34, life: 0.6, tex: 'star_08' }); }
  } else if (g.cls === 'barbarian') {
    for (let k = 0; k < 2; k++) if (fx) { if (k === 0 && D.V143VFX) { D.V143VFX.impact(Fd.scene, 'fire', p.x, p.z, { color: col, h: 4.6, r: 1.5, pal: 'crimson_fury' }); D.V143VFX.impact(Fd.scene, 'crack', p.x, p.z, { color: 0xffd45e, r: 3.0, pal: 'crimson_fury' }); } fx.burst(p.x, 1.0, p.z, { color: k ? 0xffd45e : col, count: 22, speed: 4.2, up: 2.0, size: 0.36, life: 0.6, tex: 'star_01' }); }
  } else if (g.cls === 'mage') {
    for (let k = 0; k < 3; k++) { const d = 2.2 + k * 2.0; if (fx) { fx.burst(p.x + fwdx * d, 1.2, p.z + fwdz * d, { color: col, count: 18, speed: 3.0, up: 2.8, size: 0.36, life: 0.65, tex: 'star_06' }); if (D.V143VFX) D.V143VFX.impact(Fd.scene, 'meteor', p.x + fwdx * d, p.z + fwdz * d, { color: 0xb08cff, r: 1.7, pal: 'void_violet' }); } }
  } else if (g.cls === 'rogue') {
    const dash = 3.4; if (fx) { fx.burst(p.x, 0.9, p.z, { color: 0x8ce690, count: 14, speed: 2.6, up: 1.8, size: 0.3, life: 0.5, tex: 'smoke_03' }); if (D.V143VFX) D.V143VFX.impact(Fd.scene, 'crack', p.x + fwdx * dash, p.z + fwdz * dash, { color: 0x8ce690, r: 2.0, pal: 'impact_amber' }); fx.burst(p.x + fwdx * dash, 1.0, p.z + fwdz * dash, { color: 0xd8ffd8, count: 22, speed: 3.6, up: 2.2, size: 0.32, life: 0.55, tex: 'star_08' }); }
    Fd.dodgeT = 0.2; Fd.dodgeVX = fwdx * 17; Fd.dodgeVZ = fwdz * 17;
  } else {
    for (let k = 0; k < 5; k++) { const a = p.facing + (k - 2) * 0.22; if (fx) { fx.burst(p.x + Math.sin(a) * 3.2, 1.05, p.z + Math.cos(a) * 3.2, { color: 0x7fe0c0, count: 6, speed: 1.6, up: 1.2, size: 0.3, life: 0.5, tex: 'star_06' }); if (D.V143VFX) D.V143VFX.sparks(Fd.scene, p.x + Math.sin(a) * 3.0, 1.05, p.z + Math.cos(a) * 3.0, { count: 6, color: 0x7fe0c0, dirX: Math.sin(a), dirZ: Math.cos(a), up: 1.4 }); } }
  }
  Fd.hitstop = Math.max(Fd.hitstop || 0, 0.06); Fd.kick = 0.45; Fd.heroSquash = 0.6; Fd.heroSquashDir = -1;
  Fd.flashI = 0.35;
  _heroFloat(g.skill + '!', '#ffe033', { big: true, dur: 1.0 }); /* v183 (#44722): 별표 제거 */
  _heroEmote('stars'); if(!h.nativeRig)W.heroReact('victory', { emote: false });
  try { Sfx && Sfx.ult && Sfx.ult(); Sfx && Sfx.spell && Sfx.spell(); } catch (e) {}
  _hapticsPlay('crit');
  const xp = D.addHeroXp(6);
  if (xp.ups > 0 && D.UI && D.UI.toast) D.UI.toast('모험가 레벨 업! Lv.' + xp.lvl, 'good');
  return { ok: true, skill: g.skill, cls: g.cls, cd: W.FIELD_SKILL_CD };
};

/* ================================================================ v52(?v=54): 대시 잔상(고스트) — 깜빡임(visible/opacity 토글) 완전 제거 후 반투명 잔상으로 무적/회피 표현
   v54(#50115): AdditiveBlending + emissive 흰 실루엣(#FFFFFF) → NormalBlending 반투명 하늘색(0x3ec8ff · 0.34) · 0.24s 페이드 · 씬 전환 시 잔상 확실히 정리 */
W._dashGhosts = W._dashGhosts || [];
W._dashGhostOpacity = 0.34; W._dashGhostDur = 0.24;
function _disposeDashGhost(x){
  try { if (x.g && x.g.parent) x.g.parent.remove(x.g); } catch (e) {}
  for (const m of (x.mats || [])) { try { m.dispose(); } catch (e) {} }
  try { x.clone && x.clone.traverse(o => { if (o.isSkinnedMesh && o.skeleton) o.skeleton.dispose && o.skeleton.dispose(); }); } catch (e) {}
}
W.clearDashGhosts = function(scene){
  const arr = W._dashGhosts; if (!arr || !arr.length) return 0;
  let n = 0;
  for (let i = arr.length - 1; i >= 0; i--) {
    const x = arr[i];
    if (scene && x.g && x.g.parent && x.g.parent !== scene) continue;
    _disposeDashGhost(x); arr.splice(i, 1); n++;
  }
  return n;
};
W.spawnDashGhost = function(mode, n){
  try {
    const holder = mode === 'dungeon' ? W.dungeon : W.field; const h = holder && holder.hero; const p = holder && holder.player;
    if (!h || !p || !h.model || !h.group || !THREE.SkeletonUtils) return 0;
    const scene = holder.scene; if (!scene) return 0;
    const arr = W._dashGhosts || (W._dashGhosts = []);
    /* 이전 씬(필드↔던전 등)에 남아 있던 잔상은 새 잔상 만들기 전에 확실히 제거 */
    for (let i = arr.length - 1; i >= 0; i--) { const x = arr[i]; if (!x.g || !x.g.parent || x.g.parent !== scene) { _disposeDashGhost(x); arr.splice(i, 1); } }
    const cnt = Math.max(1, n || 1);
    for (let k = 0; k < cnt; k++) {
      const clone = THREE.SkeletonUtils.clone(h.model);
      clone.position.copy(h.model.position); clone.rotation.copy(h.model.rotation); clone.scale.copy(h.model.scale);
      const mats = [];
      clone.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.frustumCulled = false; const mm = new THREE.MeshBasicMaterial({ color: 0x3ec8ff, transparent: true, opacity: W._dashGhostOpacity, depthWrite: false, blending: THREE.NormalBlending }); o.material = mm; mats.push(mm); } });
      const g = new THREE.Group(); g.add(clone); g.position.set(p.x, p.y || 0, p.z); g.rotation.y = h.group.rotation.y; scene.add(g);
      arr.push({ g: g, clone: clone, mats: mats, t: 0, dur: W._dashGhostDur });
    }
    return cnt;
  } catch (e) { return 0; }
};
W.updateDashGhosts = function(dt){
  const arr = W._dashGhosts; if (!arr || !arr.length) return;
  dt = dt || 0.016;
  for (let i = arr.length - 1; i >= 0; i--) {
    const x = arr[i]; x.t += dt; const u = x.t / x.dur;
    if (u >= 1) { _disposeDashGhost(x); arr.splice(i, 1); continue; }
    for (const m of x.mats) m.opacity = W._dashGhostOpacity * (1 - u);
  }
};

/* 필드 회피/대시: 이동 방향(없으면 바라보는 방향)으로 순간 대시 + 스쿼시&스트레치 + 먼지 퍼프 */
W.heroFieldDodge = function(){
  const Fd = W.field; if (!Fd || !Fd.hero || !D.app || D.app.mode !== 'field') return { ok: false };
  if ((Fd.dodgeCd || 0) > 0) return { ok: false, reason: 'cd' };
  const p = Fd.player; let dx = Fd.dodgeInX || Math.sin(p.facing), dz = Fd.dodgeInZ || Math.cos(p.facing);
  const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  Fd.dodgeT = 0.2; Fd.dodgeVX = dx * 16; Fd.dodgeVZ = dz * 16; Fd.dodgeCd = 1.1;
  Fd.heroSquash = 0.5; Fd.heroSquashDir = 1; Fd.heroRollT = 0; Fd._ghostTick = 0.09;
  Fd.hero && Fd.hero.dash && Fd.hero.dash();
  /* v52: 360° 공중제비(rotX) 회전·visible/opacity 깜빡임 제거 → 반투명 잔상 고스트 + Sakuga dash_burst */
  try { W.spawnDashGhost('field', 2); } catch (e) {}
  if (Fd.fx) { Fd.fx.burst(p.x, 0.2, p.z, { color: 0xf2e7cf, count: 10, speed: 1.6, up: 0.9, size: 0.3, life: 0.45, tex: 'smoke_03' }); if (D.V143VFX) D.V143VFX.sparks(Fd.scene, p.x, 0.25, p.z, { count: 5, color: 0xffffff, up: 1.2 }); }
  try { if (Fd.scene) _heroSak3D(Fd.scene, 'dash_burst', { x: p.x, y: 0.42, z: p.z, pal: 'stone_dust', size: 2.6 }); } catch (e) {}
  /* v170(#70835): 회피 시전음 — v143 skillSfx('dodge') 우선(roll+whoosh) · 없으면 GameAudio.roll 폴백 */
  try { var _vs = D.V143S && D.V143S.skillSfx; if (_vs) _vs('dodge', (W.heroGear && W.heroGear() || {}).cls, (W.audioWeaponKey ? W.audioWeaponKey(Fd.hero) : '')); else if (Sfx && Sfx.roll) Sfx.roll(); } catch (e) {}
  _hapticsPlay('dodge');
  return { ok: true };
};

/* 캐릭터 선택 3D 미리보기 (전용 WebGL 캔버스 · 360° 드래그 회전 + 관성 + 자동 회전)
   v9.9: ① dispose 시 forceContextLoss() — 장시간 세션에서 WebGL 컨텍스트 누적으로 하얀 빈 프레임이 나던 원인 제거
          ② setChar 직후 워밍업 프레임 flush(3회) — SwiftShader/첫 프레임 캡처 하얀 화면 방지
          ③ pose(angle) · flush(n) · info() 감사 API — 뼈(handslotr/l)와 무기 그립의 실제 3D 좌표를 수치로 검증
          ④ dragBy(dx) · release(vel) — 포인터 드래그로 좌우 360° 회전(관성 감쇠 후 자동 회전 복귀) */
// Camera uses both the vertical and horizontal frusta; avoids clipped feet and pedestal on narrow phones.
W.createCreatorPreview = function(canvas){
  /* v172 병렬 5 (#71271): 매 세션 새 <canvas> 로 교체 — dispose 의 forceContextLoss 로 컨텍스트를 즉시 반납해도
     다음 미리보기 열기가 '이미 lost 된 같은 캔버스 컨텍스트'를 재사용해 하얗게 뜨는 일이 없다 */
  try {
    if (canvas && canvas.parentNode && typeof document !== 'undefined' && document.createElement) {
      var _fresh = document.createElement('canvas');
      if (canvas.attributes) { for (var _ai = 0; _ai < canvas.attributes.length; _ai++) { var _at = canvas.attributes[_ai]; try { _fresh.setAttribute(_at.name, _at.value); } catch (e1) {} } }
      if (canvas.id) _fresh.id = canvas.id;
      if (canvas.className) _fresh.className = canvas.className;
      canvas.parentNode.replaceChild(_fresh, canvas);
      canvas = _fresh;
    }
  } catch (e0) {}
  let renderer = null, scene = null, cam = null, hero = null, curCls = null, curTint = 0, t = 0, alive = true;
  let yaw = -.24, yawVel = 0, holdT = 0, spinPaused = true;
  let frameId = null;
  const stageMeshes = [];
  function releaseHero(){
    if (!hero) return;
    scene.remove(hero.group);
    // SkeletonUtils clones skeletons, but their geometry and GLB maps are shared.
    const skeletons = new Set();
    hero.model?.traverse(node => {
      if (node.isSkinnedMesh && node.skeleton) skeletons.add(node.skeleton);
    });
    for (const skeleton of skeletons) skeleton.dispose();
    hero.dispose?.();
    hero = null;
  }
  function dispose(){
    if (!alive) return;
    alive = false;
    if (frameId !== null) cancelAnimationFrame(frameId);
    try {
      releaseHero();
    } finally {
      for (const mesh of stageMeshes) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      stageMeshes.length = 0;
      /* v172 병렬 5 (#71271): dispose 만으로는 컨텍스트가 즉시 반납되지 않는다 — forceContextLoss 로 WebGL 컨텍스트 즉시 해제 */
      try { renderer?.dispose(); try { renderer?.forceContextLoss?.(); } catch (e2) {} } catch (e2) {}
      renderer = scene = cam = null;
    }
  }
  try {
    /* v144: 크리에이터 미리보기는 rAF 연속 렌더(toDataURL 캡처 없음) → preserveDrawingBuffer:false 로 모바일 TBDR 비용 제거 */
    /* v172 병렬 5 (#71271): 모바일 antialias OFF(MSAA 백버퍼 절감) — 데스크톱만 antialias */
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !(W && W.isMobile), alpha: true, preserveDrawingBuffer: false });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
    scene = new THREE.Scene();
    if (W.envTex) scene.environment = W.envTex;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9fb8c8, 0.85));
    const dl = new THREE.DirectionalLight(0xfff2d8, 1.25); dl.position.set(3, 6, 4); scene.add(dl);
    const rim = new THREE.DirectionalLight(0x8fd3ff, 0.55); rim.position.set(-4, 3, -3); scene.add(rim);
    cam = new THREE.PerspectiveCamera(34, 1, 0.05, 40); cam.position.set(0, 1.32, 3.85); cam.lookAt(0, .69, 0);
    // 받침대
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(.67,.73,.12,32), new THREE.MeshStandardMaterial({color:0x6d6449,roughness:.91,metalness:.06}));
    pad.position.y = -0.06; scene.add(pad); stageMeshes.push(pad);
    const halo = new THREE.Mesh(new THREE.TorusGeometry(.63, .016, 6, 48), new THREE.MeshBasicMaterial({ color: 0xc7aa6d, transparent: true, opacity: .70, side: THREE.DoubleSide }));
    halo.rotation.x = -Math.PI / 2; halo.position.y = .003; scene.add(halo); stageMeshes.push(halo);
  } catch (e) { dispose(); }
  function resize(){
    if (!renderer) return;
    const b = canvas.getBoundingClientRect(); const w = Math.max(80, Math.round(b.width || canvas.clientWidth || 260)), h = Math.max(80, Math.round(b.height || canvas.clientHeight || 260));
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) renderer.setSize(w, h, false);
    const asp = w / h; if (Math.abs(cam.aspect - asp) > 0.001) { cam.aspect = asp; cam.position.z=D.creatorCameraDistance(asp,false);cam.updateProjectionMatrix(); }
  }
  function drawFrame(dt){
    if (!renderer || !hero) return;
    resize();
    hero.group.rotation.y = yaw;
    const actionFrame=hero.kind!=='melee'&&(hero._atkT>0||hero.inspect?.().projectiles>0||hero.inspect?.().effects>0);
    const desired=D.creatorCameraDistance(cam.aspect,actionFrame);cam.position.z+=(desired-cam.position.z)*Math.min(1,(dt||.016)*9);cam.lookAt(actionFrame?.25:0,.69,0);
    hero.group.position.y = 0;
    hero.update(dt || 0.016);
    renderer.render(scene, cam);
  }
  function flushFrames(n){ for (let i = 0; i < (n || 3); i++) { t += 0.016; try { drawFrame(0.016); } catch (e) {} } return { lost: !!(renderer && renderer.getContext && renderer.getContext().isContextLost()) }; }
  function setChar(cls, tintIdx){
    if (!renderer) return;
    const same = curCls === cls;
    const next = tintIdx | 0;
    const tint = (D.HERO_TINTS[next] || D.HERO_TINTS[0]).hex;
    if (same && hero?.setPreviewTint) {
      if (curTint !== next) hero.setPreviewTint(tint);
      curTint = next;
      return;
    }
    curCls = cls;
    curTint = next;
    releaseHero();
    if(!same)yaw=-.24;spinPaused=true;holdT=0;yawVel=0;
    try { hero = W.makeClassHero(cls, { height: 1.42, preview:true, tint }); } catch (e) { hero = null; }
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
    available(){ return !!renderer && !renderer.getContext().isContextLost(); },
    rotate(delta){ return api.pose(yaw+delta); },
    demoAttack(){ if(!hero || !hero.acts?.Attack)return false; if(hero._atkT>0)return false;if(hero.kind!=='melee')api.pose(1.15);hero.attack({dur:Math.max(.66,D.HERO_CLASSES[curCls].cd)}); return true; },
    pose(a){ spinPaused = true; holdT = 1e9; yawVel = 0; yaw = a; if (hero) { hero.update(0.016); } flushFrames(2); return yaw; },
    spin(){ holdT = 0; spinPaused = false; return true; },
    dragBy(dx){ yaw += dx; holdT = 1.8; spinPaused = true; yawVel = dx / 0.016 * 0.35; return yaw; },
    release(vel){ holdT = 1.8; yawVel = Math.max(-14, Math.min(14, vel || yawVel || 0)); return yawVel; },
    dispose
  };
  let last = performance.now();
  (function loop(){
    if (!alive) return;
    frameId = requestAnimationFrame(loop);
    if (typeof document !== 'undefined' && document.hidden) { last = performance.now(); return; }   /* v172 병렬 5: 백그라운드 탭 렌더 0 */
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
