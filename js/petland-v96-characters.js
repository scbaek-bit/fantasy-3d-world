/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — KayKit 신규 7클래스 (총 12클래스 · 5스킨 = 60종)
   출처: GeorgeQLe/assets-kaykit-3d-characters (CC0-1.0) — Mystery Monthly Series 4/5/6 + Adventurers 2.0 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const V96 = D.V96;
const THREE = window.THREE;

const NEW_CLASSES = {
  paladin: { cls: 'paladin', ko: '성기사', role: '방패 수호 · 성광 강타', file: 'assets/heroes/paladin.glb', weapon: '성스러운 망치', atk: 14, spd: 7.1, range: 2.8, cd: 0.62, hits: 2, color: '#ffe08a', skill: '성광 쇄도', skillDesc: '전방으로 성스러운 빛의 망치를 내리쳐 광역 폭발!', desc: '든든한 성기사! 묵직한 망치 강타로 주변 적을 정화해요.', atkClip: '2H_Melee_Attack_Chop', atkClip2: '2H_Melee_Attack_Slice', atkClip3: '2H_Melee_Attack_Chop', atkClip4: '2H_Melee_Attack_Slice', skillClip: '2H_Melee_Attack_Chop', icon: 'sword' },
  ninja: { cls: 'ninja', ko: '닌자', role: '초고속 연격 · 잔상 회피', file: 'assets/heroes/ninja.glb', weapon: '그림자 약탈 단검', atk: 6, spd: 8.6, range: 2.0, cd: 0.21, hits: 1, color: '#3de0ff', skill: '연옥 수리검', skillDesc: '전방으로 수리검 5연타를 날려 적을 베어 넘김!', desc: '그림자처럼 빠른 닌자! 압도적인 공격 속도로 적을 몰아쳐요.', atkClip: '1H_Melee_Attack_Stab', atkClip2: '1H_Melee_Attack_Slice_Diagonal', atkClip3: '1H_Melee_Attack_Slice_Horizontal', atkClip4: '1H_Melee_Attack_Chop', skillClip: '1H_Melee_Attack_Chop', icon: 'dagger' },
  witch: { cls: 'witch', ko: '마녀', role: '광역 저주 · 연쇄 폭발', file: 'assets/heroes/witch.glb', weapon: '별빛 빗자루', atk: 10, spd: 7.0, range: 9.8, cd: 0.78, hits: 1, color: '#c06cff', skill: '별빛 소나기', skillDesc: '하늘에서 별빛 폭탄이 쏟아져 넓은 범위를 폭발!', desc: '수상한 마녀의 별빛 마법! 먼 거리에서 연쇄 폭발을 일으켜요.', atkClip: 'Spellcast_Shoot', atkClip2: 'Spellcast_Raise', atkClip3: 'Spellcasting', atkClip4: 'Spellcast_Shoot', skillClip: 'Spellcast_Raise', icon: 'staff' },
  blackknight: { cls: 'blackknight', ko: '흑기사', role: '중갑 돌격 · 공포의 일격', file: 'assets/heroes/blackknight.glb', weapon: '심연의 대검', atk: 20, spd: 6.7, range: 3.1, cd: 0.9, hits: 1, color: '#8a7dff', skill: '심연 강타', skillDesc: '검을 땅에 꽂아 암흑 충격파를 퍼뜨립니다!', desc: '칠흑 갑옷의 흑기사! 느리지만 한 방이 무시무시해요.', atkClip: '2H_Melee_Attack_Chop', atkClip2: '2H_Melee_Attack_Slice', atkClip3: '2H_Melee_Attack_Chop', atkClip4: '2H_Melee_Attack_Slice', skillClip: '2H_Melee_Attack_Chop', icon: 'axe' },
  vampire: { cls: 'vampire', ko: '뱀파이어', role: '흡혈 · 생명력 회복', file: 'assets/heroes/vampire.glb', weapon: '붉은 발톱', atk: 9, spd: 7.8, range: 2.2, cd: 0.34, hits: 2, color: '#ff5c7a', skill: '붉은 만찬', skillDesc: '적의 생명력을 흡수해 체력을 회복합니다!', desc: '우아한 뱀파이어! 빠른 연격으로 적을 쓰러뜨리며 회복해요.', atkClip: '1H_Melee_Attack_Slice_Horizontal', atkClip2: '1H_Melee_Attack_Stab', atkClip3: '1H_Melee_Attack_Slice_Diagonal', atkClip4: '1H_Melee_Attack_Chop', skillClip: '1H_Melee_Attack_Chop', icon: 'dagger' },
  druid: { cls: 'druid', ko: '드루이드', role: '자연 마법 · 치유의 가시', file: 'assets/heroes/druid.glb', weapon: '고대 자연 지팡이', atk: 11, spd: 7.2, range: 9.2, cd: 0.72, hits: 1, color: '#7fe08a', skill: '대지의 가시', skillDesc: '전방에 자연의 가시 폭풍을 일으켜 적을 꿰뚫습니다!', desc: '숲의 수호자! 자연 마법으로 적을 꿰뚫고 아군을 치유해요.', atkClip: 'Spellcast_Shoot', atkClip2: 'Spellcast_Raise', atkClip3: 'Spellcasting', atkClip4: 'Spellcast_Shoot', skillClip: 'Spellcast_Raise', icon: 'leaf' },
  cleric: { cls: 'cleric', ko: '사제', role: '축복 · 빛의 방패', file: 'assets/heroes/cleric.glb', weapon: '축복의 홀', atk: 13, spd: 7.2, range: 3.0, cd: 0.58, hits: 2, color: '#ffe1a8', skill: '천상의 축복', skillDesc: '성스러운 빛기둥이 주변을 감싸 적을 정화하고 체력을 회복!', desc: '따뜻한 빛의 사제! 홀 강타와 축복으로 팀을 지켜요.', atkClip: 'Spellcast_Shoot', atkClip2: 'Spellcast_Raise', atkClip3: 'Spellcasting', atkClip4: 'Spellcast_Shoot', skillClip: 'Spellcast_Raise', icon: 'spark' }
};
Object.keys(NEW_CLASSES).forEach(k => { D.HERO_CLASSES[k] = NEW_CLASSES[k]; if (D.HERO_ORDER.indexOf(k) < 0) D.HERO_ORDER.push(k); });
D.HERO_ORDER.forEach(cls => D.registerClassEquipment(cls));
D.HERO_TOTAL = D.HERO_ORDER.length; // 12
D.HERO_SUBCLASS = { knight: '전사', barbarian: '버서커', mage: '마법사', rogue: '로그', ranger: '궁수', paladin: '성기사', ninja: '닌자', witch: '마녀', blackknight: '흑기사', vampire: '뱀파이어', druid: '드루이드', cleric: '사제' };
// 생존 모드 스타터 확장 (기존 5클래스의 무기를 역할에 맞게 재활용)
if (W.SV_STARTERS) {
  const add = { paladin: { weapon: 'holy', wname: '성스러운 대망치', wdesc: '전방 넓은 부채꼴 성스러운 강타', bonus: '최대 HP +28 · 성광 수호', mod: { dmg: 1.0, hp: 28, speed: 1.0 } },
    ninja: { weapon: 'daggerfan', wname: '그림자 수리검', wdesc: '부채꼴로 쏟아지는 초고속 수리검', bonus: '이동 +18% · 잔상 질주', mod: { dmg: 0.95, hp: 0, speed: 1.18 } },
    witch: { weapon: 'bolt', wname: '별빛 폭발', wdesc: '적에게 날아가 폭발하는 별빛', bonus: '오라 범위 +25% · 저주 공명', mod: { dmg: 1.08, hp: 0, speed: 1.0, aura: 1.25 } },
    blackknight: { weapon: 'boom', wname: '심연 회전검', wdesc: '적을 향해 던졌다 돌아오는 대검', bonus: '피해 +22% · 흑공포', mod: { dmg: 1.22, hp: 10, speed: 0.94 } },
    vampire: { weapon: 'daggerfan', wname: '붉은 발톱', wdesc: '연속으로 찢어내는 흡혈 발톱', bonus: '이동 +12% · 흡혈', mod: { dmg: 1.0, hp: 12, speed: 1.12 } },
    druid: { weapon: 'arrow', wname: '자연의 가시', wdesc: '여러 적을 꿰뚫는 긴 사거리 가시', bonus: '경험치 +18% · 숲의 축복', mod: { dmg: 1.0, hp: 0, speed: 1.06, xp: 1.18 } },
    cleric: { weapon: 'holy', wname: '축복의 홀', wdesc: '전방 넓은 부채꼴 축복의 빛', bonus: '최대 HP +30 · 재생', mod: { dmg: 1.0, hp: 30, speed: 1.0 } } };
  Object.keys(add).forEach(k => { if (!W.SV_STARTERS[k]) W.SV_STARTERS[k] = Object.assign({ cls: k, ko: (D.HERO_CLASSES[k] || {}).ko || k }, add[k]); });
}

/* GLB 로딩 (부팅 후 백그라운드) */
const _pending = {};
function loadNewHeroes(){
  if (!window.THREE || !THREE.GLTFLoader) return;
  const loader = new THREE.GLTFLoader();
  Object.keys(NEW_CLASSES).forEach(cls => {
    if (W.ASSETS.heroes && W.ASSETS.heroes[cls]) return;
    if (_pending[cls]) return; _pending[cls] = true;
    loader.load(NEW_CLASSES[cls].file, (g) => {
      W.ASSETS.heroes = W.ASSETS.heroes || {};
      W.ASSETS.heroes[cls] = g; _pending[cls] = false;
      D.V96_LOADED = D.V96_LOADED || {}; D.V96_LOADED[cls] = true;
      // 캐릭터 선택 화면이 열려 있으면 미리보기 갱신
      try { if (UI.creatorState && UI.creatorState().open && UI.refreshCreatorRender) UI.refreshCreatorRender(); } catch (e) {}
      try { if (D.app?.started && D.game?.hero?.cls === cls && W.field?.hero && W.refreshFieldHero) W.refreshFieldHero(); } catch (e) {}
    }, undefined, (err) => { _pending[cls] = false; try { console.warn('[v96 hero load]', cls, err); } catch (e) {} });
  });
}
function whenReady(){ try { if (W.ASSETS && W.ASSETS.heroes) loadNewHeroes(); } catch (e) {} }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { whenReady(); setTimeout(whenReady, 2500); });
else { whenReady(); setTimeout(whenReady, 2500); }

/* 로딩 상태/캐릭터 목록 API */
Object.assign(V96.api, {
  heroes(){ return D.HERO_ORDER.map(k => { const c = D.HERO_CLASSES[k]; return { cls: k, ko: c.ko, role: c.role, color: c.color, loaded: !!(W.ASSETS && W.ASSETS.heroes && W.ASSETS.heroes[k]), new: !!NEW_CLASSES[k] }; }); },
  heroCount(){ return { classes: D.HERO_ORDER.length, tints: D.HERO_TINTS.length, skins: D.HERO_ORDER.length * D.HERO_TINTS.length }; },
  /* v54(#49984): 캐릭터 선택창이 열리면 미로딩 클래스 GLB 전부 즉시 로드 트리거 (완료 콜백이 미리보기 갱신) */
  preloadHeroes(){ loadNewHeroes(); return Object.keys(NEW_CLASSES).filter(k => !(W.ASSETS && W.ASSETS.heroes && W.ASSETS.heroes[k])); },
  heroLoading(){ return Object.keys(NEW_CLASSES).filter(k => !(W.ASSETS && W.ASSETS.heroes && W.ASSETS.heroes[k])); },
  setHeroClass(cls){ const ok = W.setHeroClass ? W.setHeroClass(cls) : false; if (ok) { try { if (W.refreshFieldHero) W.refreshFieldHero(); } catch (e) {} UI.refreshHud && UI.refreshHud(); } return ok; }
});
setTimeout(() => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} }, 0);
window.addEventListener('DOMContentLoaded', () => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} });

})(window.CPL);
