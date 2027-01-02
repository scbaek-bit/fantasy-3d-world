/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) ?v=171 — 병렬 C: 다중 액티브 스킬 3슬롯 + 궁극기 + 12클래스 고유 3D 모션
   ────────────────────────────────────────────────────────────────────────────────
   ① 액티브 스킬 슬롯 3개(①②③) + 궁극기(ULT) — 12클래스 전부
      · 저장: D.game.hero.skills = ['sig','dash','nova'] (additive · 로드 시 기본값 보충)
      · hero.skillId 는 하위 호환용으로 슬롯① 과 동기 (v105 V.equipped · v125 syncSkillBtn 그대로 동작)
   ② MP(v142 V105.mp/maxMp/setMp) 연동 — 슬롯/궁극기마다 소모량이 다르다 · 부족하면 토스트 금지(dim + aria-disabled)
   ③ 쿨타임 개별화 — 슬롯①은 Fd.skillCd(월드가 감산) · ②③은 Fd._v143Cd[] · 궁극기는 Fd._v143UltCd (이 모듈 tick 이 감산)
   ④ 상태별 3D 모션 클립 — 무기군/KayKit 클립 재사용 (1H/2H/Spellcast/Dodge/Cheer/Slice …) → h.play(clip, ts, true)
   ⑤ 전투 연출은 링 0개 원칙 — 원형 라인 메시·링 풀을 호출하지 않는다 · Sakuga 스프라이트 + fx.burst 파티클만
   ⑥ HUD: #btnSkill(①) + #btnSkill2(②) + #btnSkill3(③) + #btnUlt(ULT) · 쿨 부채꼴 · MP 비용 pill · 궁극기 충전 링
   ⑦ 스킬 편성 시트(#v143SkillSheet) — 슬롯 3칸에 풀 스킬 배치(길게 누르기 또는 레이디얼 '스킬 교체')
   ※ 충돌 방지: 전투 연출·오락실 본체 파일 무접촉 (런타임 래핑만 — 이 파일은 신규 모듈)
   ──────────────────────────────────────────────────────────────────────────────── */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  const W = D.W || {}, UI = D.UI || {};
  const V = D.V105 = D.V105 || {};
  const V143 = D.V143S = D.V143S || {};
  const $ = (s) => document.querySelector(s);
  const Sfx = () => window.GameAudio || {};
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const CHIBI = 'assets/icons/chibi/128/';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const VER = '?v=171';

  /* ================================================================ 0-b) v170(#70835): MP 스킬 · ULT · 회피 시전 효과음
     기존 js/audio.js(GameAudio) 와 SfxJuice(Web Audio) 를 스킬 종류별로 확실히 울린다 —
     근접 베기(whoosh+hit) · 마법·화염·번개(spell+boom) · 수호·방패(clang+thud) · 연사(bowShot/spell) · 치유(rest) · ULT(ult+thud+ultBoom) · 회피(roll+whoosh).
     같은 종류 110~260ms 겹침 가드(쿨다운 · 연타 중복 음 겹침 0). */
  const _sfxLastAt = {};
  const SKILL_SFX_GAP = { sig: 110, dash: 120, nova: 120, volley: 100, heal: 200, ult: 260, dodge: 110 };
  const CLS_SFX_GROUP = { knight: 'shield', paladin: 'holy', cleric: 'holy', barbarian: 'melee', rogue: 'melee', ninja: 'melee', blackknight: 'melee', vampire: 'melee', mage: 'magic', witch: 'magic', druid: 'magic', ranger: 'ranged' };
  function skillSfx(kind, cls, wk) {
    try {
      const now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      const key = String(kind || 'sig');
      const gap = SKILL_SFX_GAP[key] != null ? SKILL_SFX_GAP[key] : 110;
      if (_sfxLastAt[key] != null && now - _sfxLastAt[key] < gap) return false;   /* 중복·겹침 가드 */
      _sfxLastAt[key] = now;
      const S = Sfx(); const J = window.SfxJuice || null;
      const grp = CLS_SFX_GROUP[cls] || 'melee';
      const call = (n, a, b, c, d) => { try { if (S && typeof S[n] === 'function') S[n](a, b, c, d); } catch (e) {} };
      const jcall = (n, a) => { try { if (J && typeof J[n] === 'function') J[n](a); } catch (e) {} };
      try { S.unlock && S.unlock(); } catch (e) {}
      if (key === 'ult') { call('thud'); call('ult'); call('spell'); call('whoosh', 2, wk || ''); jcall('ultBoom'); }
      else if (key === 'dodge') { call('roll'); call('whoosh', 1, wk || ''); }
      else if (key === 'heal') { call('rest'); jcall('upgrade'); }
      else if (key === 'dash') { call('whoosh', 2, wk || ''); call('roll'); if (grp === 'magic') call('spell'); jcall('hit'); }
      else if (key === 'nova') {
        if (grp === 'shield' || grp === 'holy') { call('clang'); call('thud'); }
        else if (grp === 'magic') { call('spell'); call('boom'); }
        else { call('thud'); call('whoosh', 2, wk || ''); }
        jcall('hit');
      } else if (key === 'volley') {
        if (grp === 'ranged') { call('bowShot'); call('whoosh', 2, wk || ''); } else call('spell');
      } else { /* sig — 클래스 고유 기본 스킬 */
        if (grp === 'magic') { call('spell'); call('boom'); }
        else if (grp === 'ranged') { call('bowShot'); call('whoosh', 1, wk || ''); jcall('hit'); }
        else if (grp === 'shield' || grp === 'holy') { call('clang'); call('whoosh', 2, wk || ''); jcall('hit'); }
        else { call('whoosh', 2, wk || ''); call('thud'); jcall('hit'); }
      }
      return true;
    } catch (e) { return false; }
  }
  const _wkOf = (h) => { try { return (W.audioWeaponKey ? W.audioWeaponKey(h) : '') || ''; } catch (e) { return ''; } };

  /* ================================================================ 0) 수치 규칙
     sig 피해 = 기존 유지(hero.js starterFieldAction 3.84×) · dash/nova 2.2× · volley 1.5××3 · heal 20%+넉백 · ULT 8.0× + 범위 5.5m */
  const KIND = {
    sig:    { mp: 20, cd: 8,  mult: 3.84 },
    dash:   { mp: 25, cd: 5,  mult: 2.2 },
    nova:   { mp: 40, cd: 7,  mult: 2.2 },
    volley: { mp: 30, cd: 6,  mult: 1.5 },
    heal:   { mp: 35, cd: 12, mult: 0 },
    ult:    { mp: 60, cd: 12, mult: 8.0 }
  };
  /* v143 (#43931): 스킬 아이콘 의미 1:1 — 회피(armored_boots)·점프(jump_spring)·물약(potion/snack/mp_potion)과 절대 겹치지 않는다.
     · dash = 질주/번개/칼바람 계열 (신발 금지) · nova = 폭발/충격파 계열 (파란 구슬 금지) · volley = 화살/가시/빛 세례 · heal = 회복(heart_hp) */
  const KIND_ICON = { dash: 'bolt_energy', nova: 'sparkle_pop', volley: 'quiver_of_arrows', heal: 'heart_hp' };
  /* 클래스별 4슬롯(①②③ + 궁극기) 아이콘 — 12클래스 전수, 한 클래스 안에서 4개 + 회피/점프/물약 3종과 중복 0 (전수 검산은 tests/v143-multiskill.test.js) */
  const CLASS_ICON = {
    knight:      { sig: 'kite_shield',   dash: 'wind_dagger',   nova: 'sparkle_pop',   ult: 'holy_hammer' },   /* 방패 강타 · 질풍 돌진 · 수호의 함성 · 성십자 심판 */
    barbarian:   { sig: 'flail',         dash: 'bolt_energy',   nova: 'warhammer',     ult: 'flame_hot' },     /* 회전 베기 · 광폭 돌진 · 대지 강타 · 폭풍 회오리 */
    mage:        { sig: 'flame_hot',     volley: 'fire_staff',  nova: 'sparkle_pop',   ult: 'star_wand' },     /* 유성 낙하 · 불꽃 세례 · 마력 폭발 · 별의 심판 */
    rogue:       { sig: 'bolt_energy',   dash: 'wind_dagger',   nova: 'sparkle_pop',   ult: 'throwing_knife' },/* 그림자 돌진 · 그림자 연격 · 칼날 폭풍 · 천 개의 칼날 */
    ranger:      { sig: 'target_aim',    volley: 'quiver_of_arrows', heal: 'heart_hp', ult: 'bow' },           /* 연속 화살 · 화살 폭풍 · 바람의 가호 · 화살 비 */
    paladin:     { sig: 'sparkle_pop',   dash: 'bolt_energy',   nova: 'star_gold',     ult: 'holy_hammer' },   /* 성광 쇄도 · 성스러운 돌진 · 심판의 빛 · 천상의 심판 */
    ninja:       { sig: 'boomerang',     dash: 'wind_dagger',   nova: 'throwing_knife', ult: 'katana' },        /* 연옥 수리검 · 순간 참격 · 수리검 폭풍 · 연옥 폭풍 */
    witch:       { sig: 'star_gold',     volley: 'star_wand',   nova: 'aura_shard',    ult: 'moon_night' },    /* 별빛 소나기 · 별빛 세례 · 저주 폭발 · 별의 노래 */
    blackknight: { sig: 'aura_shard',    dash: 'bolt_energy',   nova: 'sparkle_pop',   ult: 'war_scythe' },    /* 심연 강타 · 심연 돌격 · 공포의 파동 · 심연의 낙하 */
    vampire:     { sig: 'heart_hp',      dash: 'wind_dagger',   nova: 'flame_hot',     ult: 'moon_night' },    /* 붉은 만찬 · 박쥐 돌진 · 피의 폭발 · 핏빛 월광 */
    druid:       { sig: 'javelin',       volley: 'throwing_knife', heal: 'heart_hp',   ult: 'emerald_shield' },/* 대지의 가시 · 가시 세례 · 자연의 치유 · 세계수의 분노 */
    cleric:      { sig: 'star_gold',     volley: 'sparkle_pop', heal: 'heart_hp',      ult: 'spell_tome' }     /* 천상의 축복 · 축복의 빛 · 치유의 기도 · 대축복 */
  };

  /* ================================================================ v171(#71142): 현재 장착 무기 계열 · 직업(hero.cls)에 맞는 특수 스킬 3종 + ULT 아이콘 자동 매칭
     44593: 기사(칼·망치)인데 우하단 스킬 칸이 활(thunder_bow)·번개(bolt_energy)·별(star_gold) 고정 →
     무기 계열(blade/bow/dagger/staff)의 치비 PNG 로 통일한다. CLASS_ICON(기존 12클래스 4슬롯 계약)은 그대로 두고
     makeDef 가 장착 무기 계열의 LOADOUT_ICONS 를 우선 사용한다. */
  const WEAPON_FAMILY_BY_CLASS = {
    knight: 'blade', paladin: 'blade', barbarian: 'blade', blackknight: 'blade',
    ranger: 'bow',
    rogue: 'dagger', ninja: 'dagger', vampire: 'dagger',
    mage: 'staff', witch: 'staff', druid: 'staff', cleric: 'staff'
  };
  const WEAPON_FAMILY_ART = {
    sword: 'blade', longsword: 'blade', dragon_blade: 'blade', warhammer: 'blade', mace: 'blade', holy_hammer: 'blade', gold_hammer: 'blade',
    battle_axe: 'blade', axe: 'blade', halberd: 'blade', shadow_scythe: 'blade', war_scythe: 'blade', frost_spear: 'blade', spear: 'blade',
    crossbow: 'bow', longbow: 'bow', thunder_bow: 'bow', bow: 'bow',
    dagger: 'dagger', dual_daggers: 'dagger', scimitar: 'dagger', throwing_knife: 'dagger', wind_dagger: 'dagger', katana: 'dagger', blowgun: 'dagger', javelin: 'dagger',
    magic_staff: 'staff', ice_wand: 'staff', phoenix_staff: 'staff', magic_wand: 'staff', lightning_rod: 'staff', star_wand: 'staff', spell_tome: 'staff'
  };
  /* 클래스별 4슬롯(①②③ + ULT) — 무기 계열 아이콘만 사용: 검·방패·망치 / 활·화살 / 단검 / 지팡이·오브 */
  const LOADOUT_ICONS = {
    knight:      { sig: 'kite_shield',   dash: 'wind_dagger',  nova: 'round_shield', ult: 'holy_hammer' },
    paladin:     { sig: 'warhammer',     dash: 'kite_shield',  nova: 'holy_hammer',  ult: 'gold_hammer' },
    barbarian:   { sig: 'battle_axe',    dash: 'axe',          nova: 'halberd',      ult: 'warhammer' },
    blackknight: { sig: 'shadow_scythe', dash: 'frost_spear',  nova: 'war_scythe',   ult: 'longsword' },
    ranger:      { sig: 'thunder_bow',   volley: 'quiver_of_arrows', heal: 'heart_hp', ult: 'bow' },
    rogue:       { sig: 'dagger',        dash: 'dual_daggers', nova: 'scimitar',     ult: 'throwing_knife' },
    ninja:       { sig: 'throwing_knife', dash: 'wind_dagger', nova: 'blowgun',      ult: 'katana' },
    vampire:     { sig: 'dagger',        dash: 'wind_dagger',  nova: 'heart_hp',     ult: 'moon_night' },
    mage:        { sig: 'fire_staff',    volley: 'phoenix_staff', nova: 'lightning_rod', ult: 'star_wand' },
    witch:       { sig: 'star_wand',     volley: 'magic_wand', nova: 'lightning_rod', ult: 'moon_night' },
    druid:       { sig: 'spear',         volley: 'javelin',    heal: 'heart_hp',     ult: 'emerald_shield' },
    cleric:      { sig: 'magic_wand',    volley: 'spell_tome', heal: 'heart_hp',     ult: 'phoenix_staff' }
  };
  function equippedWeaponId(){
    try {
      const h = D.game && D.game.hero;
      const id = h && h.equip && Object.prototype.hasOwnProperty.call(h.equip, 'weapon') ? h.equip.weapon : null;
      if (id) {
        const e = (D.EQUIPS_BY_ID && D.EQUIPS_BY_ID[id]) || null;
        if (e && e.ko && /활|석궁|단검|검|망치|철퇴|도끼|할버드|낫|창|수리검|총|지팡이|마법봉|완드|법서|성서|수정구/.test(e.ko)) return { id: id, ko: e.ko };
        const art = (D.equipIcon ? D.equipIcon(id) : '');
        if (art) return { id: id, ko: art };
      }
      if (W && typeof W.heroGear === 'function') { const g = W.heroGear(); if (g && g.equipWeapon) { const art2 = (D.equipIcon ? D.equipIcon(g.equipWeapon) : ''); return { id: String(g.equipWeapon), ko: art2 || '' }; } }
    } catch (e) {}
    return null;
  }
  function weaponFamily(cls){
    cls = cls || clsOf();
    const w = equippedWeaponId();
    if (w) {
      const ko = String(w.ko || '');
      let f = null;
      if (/활|석궁/.test(ko)) f = 'bow'; else if (/단검|수리검|쌍검|낫|카타나|수리검|총/.test(ko)) f = 'dagger'; else if (/지팡이|마법봉|완드|법서|성서|수정구|부적|보주/.test(ko)) f = 'staff'; else if (/검|망치|철퇴|도끼|할버드|창|도/.test(ko)) f = 'blade';
      if (!f) f = WEAPON_FAMILY_ART[w.ko] || WEAPON_FAMILY_ART[w.id] || null;
      if (f) return f;
    }
    return WEAPON_FAMILY_BY_CLASS[cls] || 'blade';
  }
  function loadoutIcon(cls, kind){
    const t = LOADOUT_ICONS[cls] || LOADOUT_ICONS.knight;
    if (t && t[kind]) return t[kind];
    return null;
  }

  /* v146(#65295·#65316·#65343): v144 인라인 SVG 실루엣 폐기 — v143 치비/게임 PNG 아이콘(::before)과 엄지 원호 다이얼로 롤백.
     아이콘은 CSS 변수 --v143-ico(① ~ ⑦) · --v134-attack-icon(공격) · --v125-skill-icon(①) 가 그대로 담당한다. */
  const KIND_SHORT = { sig: '강타', dash: '돌진', nova: '함성', volley: '연사', heal: '치유', ult: '심판' };

  /* ================================================================ 1) 12클래스 × 스킬 세트 (모션 = 보유 KayKit 클립만) */
  const CLASS_SKILLS = {
    knight: {
      sig:  { ko: '방패 강타', short: '강타',   desc: '방패로 전방을 강타 — 전방 3m 충격파', motion: '1H_Melee_Attack_Chop', pal: 'azure_steel' },
      dash: { ko: '질풍 돌진', short: '돌진',   desc: '전방으로 돌진해 지나가는 적을 베어 넘깁니다.', motion: 'Dodge_Forward', pal: 'azure_steel' },
      nova: { ko: '수호의 함성', short: '함성', desc: '주변 360° 적을 밀쳐내는 강한 충격파를 퍼뜨립니다.', motion: 'Cheer', pal: 'azure_steel' },
      ult:  { ko: '성십자 심판', short: '심판', desc: '성스러운 십자 참격으로 전방을 대폭발시킵니다.', motion: '1H_Melee_Attack_Slice_Horizontal', icon: 'angel_ring', pal: 'impact_amber' }
    },
    barbarian: {
      sig:  { ko: '회전 베기', short: '회전',   desc: '주변 360° 광역 회전 참격 + 거대한 밀치기', motion: '2H_Melee_Attack_Spin', pal: 'crimson_fury' },
      nova: { ko: '대지 강타', short: '대지',   desc: '도약 후 내리쳐 주변 360° 적을 한 번에 날려버립니다.', motion: '2H_Melee_Attack_Chop', pal: 'crimson_fury' },
      dash: { ko: '광폭 돌진', short: '돌진',   desc: '앞으로 내달리며 지나가는 길의 모든 적을 밀어냅니다.', motion: 'Dodge_Forward', pal: 'crimson_fury' },
      ult:  { ko: '폭풍 회오리', short: '폭풍', desc: '모든 것을 삼키는 회오리 참격 — 대지를 불태웁니다.', motion: '2H_Melee_Attack_Spin', icon: 'flame_hot', pal: 'crimson_fury' }
    },
    mage: {
      sig:    { ko: '유성 낙하', short: '유성', desc: '전방에 유성 3연 폭발 — 넓은 범위 마법 피해', motion: 'Spellcast_Raise', pal: 'void_violet' },
      volley: { ko: '불꽃 세례', short: '불꽃', desc: '전방 먼 곳까지 3연속 폭발을 일으켜 적을 휩쓸어요.', motion: 'Spellcast_Shoot', pal: 'void_violet' },
      nova:   { ko: '마력 폭발', short: '폭발', desc: '주변 360°에 마력을 폭발시켜 적을 밀쳐냅니다.', motion: 'Spellcasting', pal: 'void_violet' },
      ult:    { ko: '별의 심판', short: '심판', desc: '거대한 유성이 전장을 쓸어버립니다.', motion: 'Spellcast_Raise', icon: 'star_wand', pal: 'void_violet' }
    },
    rogue: {
      sig:  { ko: '그림자 돌진', short: '그림자', desc: '그림자 속으로 순간 돌진 — 지나간 자리를 연격!', motion: '1H_Melee_Attack_Stab', pal: 'impact_amber' },
      dash: { ko: '그림자 연격', short: '연격', desc: '그림자처럼 파고들어 지나가는 적을 빠르게 베어 넘깁니다.', motion: 'Dodge_Forward', pal: 'impact_amber' },
      nova: { ko: '칼날 폭풍', short: '폭풍',   desc: '주변 360°에 칼날을 휘둘러 적을 모두 베어냅니다.', motion: '2H_Melee_Attack_Spin', pal: 'impact_amber' },
      ult:  { ko: '천 개의 칼날', short: '칼날비', desc: '십자 참격이 연달아 폭발합니다.', motion: '1H_Melee_Attack_Slice_Diagonal', icon: 'throwing_knife', pal: 'impact_amber' }
    },
    ranger: {
      sig:    { ko: '연속 화살', short: '연사', desc: '전방 부채꼴 5연 화살 폭풍!', motion: 'Spellcast_Shoot', pal: 'azure_steel' },
      volley: { ko: '화살 폭풍', short: '화살', desc: '전방 먼 곳까지 화살을 쏟아내 3연속으로 꿰뚫습니다.', motion: 'Spellcast_Shoot', pal: 'azure_steel' },
      heal:   { ko: '바람의 가호', short: '가호', desc: '체력을 20% 회복하고 주변 적을 바람으로 밀쳐냅니다.', motion: 'Cheer', pal: 'azure_steel' },
      ult:    { ko: '화살 비', short: '화살비',   desc: '하늘에서 화살 12발이 쏟아집니다.', motion: 'Spellcast_Raise', icon: 'quiver_of_arrows', pal: 'azure_steel' }
    },
    paladin: {
      sig:  { ko: '성광 망치', short: '망치',   desc: '성광을 두른 망치를 내리쳐 전방을 정화합니다.', motion: '2H_Melee_Attack_Chop', pal: 'impact_amber' },
      dash: { ko: '성스러운 돌진', short: '돌진', desc: '성광 방패와 함께 돌진해 지나가는 적을 정화합니다.', motion: 'Dodge_Forward', pal: 'impact_amber' },
      nova: { ko: '심판의 망치', short: '심판',   desc: '주변 360°에 심판의 망치를 내리쳐 적을 물리칩니다.', motion: 'Cheer', pal: 'impact_amber' },
      ult:  { ko: '천상의 심판', short: '천상', desc: '천상의 빛기둥이 적을 내리칩니다.', motion: '2H_Melee_Attack_Chop', icon: 'holy_hammer', pal: 'impact_amber' }
    },
    ninja: {
      sig:  { ko: '연옥 수리검', short: '수리검', desc: '전방으로 수리검을 던져 적을 베어 넘깁니다.', motion: '1H_Melee_Attack_Stab', pal: 'impact_amber' },
      dash: { ko: '순간 참격', short: '참격',   desc: '잔상을 남기며 돌진해 지나가는 적을 베어 넘깁니다.', motion: 'Dodge_Forward', pal: 'impact_amber' },
      nova: { ko: '수리검 폭풍', short: '폭풍', desc: '주변 360°로 수리검을 뿌려 적을 한 번에 베어냅니다.', motion: '1H_Melee_Attack_Slice_Horizontal', pal: 'impact_amber' },
      ult:  { ko: '연옥 폭풍', short: '연옥',   desc: '연옥의 회전 참격이 전장을 휩씁니다.', motion: '2H_Melee_Attack_Spin', icon: 'katana', pal: 'impact_amber' }
    },
    witch: {
      sig:    { ko: '별빛 소나기', short: '별빛', desc: '전방에 별빛이 쏟아져 적을 태웁니다.', motion: 'Spellcast_Raise', pal: 'void_violet' },
      volley: { ko: '별빛 세례', short: '세례',  desc: '전방 먼 곳까지 별빛이 쏟아져 3연속 폭발합니다.', motion: 'Spellcast_Shoot', pal: 'void_violet' },
      nova:   { ko: '저주 폭발', short: '저주',  desc: '주변 360°에 저주의 충격파를 터뜨립니다.', motion: 'Spellcasting', pal: 'void_violet' },
      ult:    { ko: '별의 노래', short: '노래',  desc: '별빛 유성이 쏟아지고 번개가 내리칩니다.', motion: 'Spellcast_Raise', icon: 'moon_night', pal: 'void_violet' }
    },
    blackknight: {
      sig:  { ko: '심연 강타', short: '강타',   desc: '어둠을 두르고 내리쳐 전방을 부숩니다.', motion: '2H_Melee_Attack_Chop', pal: 'void_violet' },
      dash: { ko: '심연 돌격', short: '돌격',   desc: '어둠을 두르고 돌진해 지나가는 적을 짓밟습니다.', motion: 'Dodge_Forward', pal: 'void_violet' },
      nova: { ko: '공포의 파동', short: '파동', desc: '주변 360°에 공포의 충격파를 퍼뜨립니다.', motion: '2H_Melee_Attack_Spin', pal: 'void_violet' },
      ult:  { ko: '심연의 낙하', short: '낙하', desc: '심연의 대검이 대지를 가릅니다.', motion: '2H_Melee_Attack_Slice', icon: 'war_scythe', pal: 'void_violet' }
    },
    vampire: {
      sig:  { ko: '붉은 만찬', short: '만찬',   desc: '붉은 참격으로 적의 기력을 빼앗습니다.', motion: '1H_Melee_Attack_Stab', pal: 'crimson_fury' },
      dash: { ko: '박쥐 돌진', short: '돌진',   desc: '박쥐 떼로 흩어져 돌진하며 지나가는 적의 기력을 빼앗습니다.', motion: 'Dodge_Forward', pal: 'crimson_fury' },
      nova: { ko: '피의 폭발', short: '폭발',   desc: '주변 360°에 붉은 충격파를 터뜨립니다.', motion: 'Cheer', pal: 'crimson_fury' },
      ult:  { ko: '핏빛 월광', short: '월광',   desc: '붉은 달빛이 적을 삼킵니다.', motion: '1H_Melee_Attack_Slice_Horizontal', icon: 'heart_hp', pal: 'crimson_fury' }
    },
    druid: {
      sig:    { ko: '대지의 가시', short: '가시', desc: '전방에 가시가 솟아나 적을 꿰뚫습니다.', motion: 'Spellcast_Shoot', pal: 'azure_steel' },
      volley: { ko: '가시 세례', short: '세례',  desc: '전방 먼 곳까지 가시가 솟아나 3연속으로 적을 꿰뚫습니다.', motion: 'Spellcast_Raise', pal: 'azure_steel' },
      heal:   { ko: '자연의 치유', short: '치유', desc: '체력을 20% 회복하고 주변 적을 가시로 밀쳐냅니다.', motion: 'Cheer', pal: 'azure_steel' },
      ult:    { ko: '세계수의 분노', short: '분노', desc: '대지가 갈라지고 세계수의 빛이 솟습니다.', motion: 'Spellcast_Raise', icon: 'emerald_shield', pal: 'azure_steel' }
    },
    cleric: {
      sig:    { ko: '천상의 축복', short: '축복', desc: '하늘의 빛으로 적을 정화합니다.', motion: 'Spellcast_Raise', pal: 'impact_amber' },
      volley: { ko: '축복의 빛', short: '빛',  desc: '전방 먼 곳까지 빛이 쏟아져 3연속 폭발합니다.', motion: 'Spellcast_Shoot', pal: 'impact_amber' },
      heal:   { ko: '치유의 기도', short: '치유', desc: '체력을 20% 회복하고 주변 적을 빛으로 정화합니다.', motion: 'Cheer', pal: 'impact_amber' },
      ult:    { ko: '대축복', short: '대축복',     desc: '거대한 빛기둥이 전장을 감쌉니다.', motion: 'Spellcast_Raise', icon: 'spell_tome', pal: 'impact_amber' }
    }
  };
  const DEFAULT_SLOTS = {
    knight: ['sig', 'dash', 'nova'], barbarian: ['sig', 'nova', 'dash'], mage: ['sig', 'volley', 'nova'], rogue: ['sig', 'dash', 'nova'],
    ranger: ['sig', 'volley', 'heal'], paladin: ['sig', 'dash', 'nova'], ninja: ['sig', 'dash', 'nova'], witch: ['sig', 'volley', 'nova'],
    blackknight: ['sig', 'dash', 'nova'], vampire: ['sig', 'dash', 'nova'], druid: ['sig', 'volley', 'heal'], cleric: ['sig', 'volley', 'heal']
  };
  const EXTRA_ORDER = ['sig', 'dash', 'nova', 'volley', 'heal'];

  /* ================================================================ 2) 조회 헬퍼 */
  function clsOf() { try { return (D.game && D.game.hero && D.game.hero.cls) || 'knight'; } catch (e) { return 'knight'; } }
  function defsOf(cls) { return CLASS_SKILLS[cls] || CLASS_SKILLS.knight; }
  function defaultSlots(cls) { return (DEFAULT_SLOTS[cls] || DEFAULT_SLOTS.knight).slice(); }
  function validKind(cls, id) { const t = defsOf(cls); return id === 'sig' ? !!t.sig : (id !== 'ult' && !!t[id]); }
  function poolKinds(cls) { const t = defsOf(cls); const out = []; for (const k of EXTRA_ORDER) if (t[k]) out.push(k); return out; }
  function clsColor(cls) { try { const c = (D.HERO_CLASSES[cls] || {}).color || '#bfe0ff'; return parseInt(String(c).replace('#', ''), 16) || 0xbfe0ff; } catch (e) { return 0xbfe0ff; } }
  function sakPal(cls) { try { return (D.Sakuga && D.Sakuga.palForClass && D.Sakuga.palForClass(cls)) || 'azure_steel'; } catch (e) { return 'azure_steel'; } }
  function prefersReduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }

  /* 저장 스키마: hero.skills (길이 3, 유효하지 않으면 클래스 기본값) · hero.skillId 는 슬롯① 과 동기(하위 호환) */
  function heroSkills(cls) {
    const h = D.game && D.game.hero;
    const defArr = (DEFAULT_SLOTS[cls] || DEFAULT_SLOTS.knight);
    if (!h) return defArr;
    let arr = h._v143Skills; const src = h.skills;
    const stale = !Array.isArray(arr) || arr._cls !== cls || !Array.isArray(src) || src.length < 3 || src[0] !== arr[0] || src[1] !== arr[1] || src[2] !== arr[2];
    if (stale) {
      arr = (Array.isArray(src) ? src.slice(0, 3) : defArr.slice());
      while (arr.length < 3) arr.push(defArr[arr.length]);
      arr = arr.map((id, i) => validKind(cls, id) ? id : defArr[i]);
      arr._cls = cls;
      h.skills = arr.slice();
      h._v143Skills = arr;
    }
    if (h.skillId !== arr[0]) h.skillId = arr[0];
    return arr;
  }
  function makeDef(cls, kind, slot) {
    const t = defsOf(cls); const raw = t[kind] || t.sig; const k = t[kind] ? kind : 'sig';
    const base = KIND[k] || KIND.sig;
    let icon;
    const ci = (CLASS_ICON[cls] || {})[k];
    if (k === 'sig') icon = ci || (D.SKILL_ICON && D.SKILL_ICON[cls]) || 'longsword';
    else if (k === 'ult') icon = ci || raw.icon || 'holy_hammer';
    else icon = ci || raw.icon || KIND_ICON[k] || 'sparkle_pop';
    const _li = loadoutIcon(cls, k);
    if (_li) icon = _li;   /* v171(#71142): 현재 장착 무기 계열 · 직업에 맞는 특수 스킬/ULT 아이콘 자동 매칭 */
    const short = raw.short || KIND_SHORT[k] || String(raw.ko || '').slice(0, 2);
    return { id: k, kind: k, ko: raw.ko, short: short, desc: raw.desc || '', motion: raw.motion || '1H_Melee_Attack_Chop', pal: raw.pal || null, icon: icon, mp: base.mp, cd: base.cd, mult: base.mult, slot: slot };
  }
  function slotDef(cls, i) { return makeDef(cls, heroSkills(cls)[i] || 'sig', i); }
  function ultDef(cls) { return makeDef(cls, 'ult', 'ult'); }

  /* ================================================================ 3) 쿨타임 · MP */
  /* v151 (#66845): 던전 모드도 v143 스킬 홀더 — 광장 Fd(W.field) 와 던전 G(W.dungeon) 를 모드에 따라 라우팅 */
  function modeOf() { return (D.app && D.app.mode) || ''; }
  function holder() {
    const mode = modeOf();
    if (mode === 'dungeon') { const G = W.dungeon; if (!G || !G.hero || !G.player) return null; return G; }
    const Fd = W.field; if (!Fd || !Fd.hero || !Fd.player) return null; return Fd;
  }
  function combatHolder() { const H = holder(); return H || W.field || null; }
  function cdsArr(Fd) { if (!Array.isArray(Fd._v143Cd)) Fd._v143Cd = [0, 0, 0]; return Fd._v143Cd; }
  function cdOf(Fd, i) { if (!Fd) return 0; if (i === 0) return Math.max(0, Fd.skillCd || 0); return Math.max(0, cdsArr(Fd)[i] || 0); }
  function setCd(Fd, i, v) { if (i === 0) Fd.skillCd = v; cdsArr(Fd)[i] = v; }
  function ultCdOf(Fd) { return Math.max(0, (Fd && Fd._v143UltCd) || 0); }
  function mpNow() { return (V && typeof V.mp === 'function') ? V.mp() : 0; }
  function mpMax() { return (V && typeof V.maxMp === 'function') ? V.maxMp() : 60; }
  function spendMp(n) { try { if (V && V.setMp) V.setMp(Math.max(0, mpNow() - n)); } catch (e) {} }

  /* 지연 발동 큐 (궁극기 파동 · 3연 폭발 · 시네마틱 해제) — tick 이 dt 로 감산 */
  const Q = [];
  function later(t, fn) { Q.push({ t: Math.max(0, +t || 0), fn: fn }); }

  /* ================================================================ 4) 3D 모션 · 연출 (링 0개) */
  function applyMotion(h, motion, dur) {
    try {
      if (!h || !motion || typeof h.play !== 'function') return false;
      const act = h.acts && h.acts[motion]; if (!act) return false;
      let clipDur = 0.8; try { clipDur = (act.getClip && act.getClip().duration) || 0.8; } catch (e) {}
      const ts = Math.max(1.0, Math.min(3.6, clipDur / Math.max(0.3, dur || 0.6)));
      h.play(motion, ts, true);
      h._motion = motion; try { h._atkName = motion; } catch (e) {}
      return true;
    } catch (e) { return false; }
  }
  /* v167: Sakuga 2D 스프라이트시트 → LowPolyVFX 3D 로우폴리(초승달 리본 · 불티 · 충격파). 처리했으면 true.
     LowPolyVFX 미탑재(단독 로드 · 구형 · Node 테스트)에서는 false → 기존 Sakuga 폴백(안전 강등 계약). */
  const SAK3D_COL = { impact_amber: 0xffd45e, azure_steel: 0x9fe8ff, crimson_fury: 0xff6a4a, void_violet: 0xc78bff, stone_dust: 0xd8c2a0 };
  const SAK3D_SLASH = { slash_horizontal: 1, slash_cross: 1, slash_rising: 1, slash_overhead: 1, slash_spin: 1, thrust_pierce: 1 };
  function lp3d() {
    try {
      const LP = (typeof window !== 'undefined' && window.LowPolyVFX) ? window.LowPolyVFX : (D.LowPolyVFX || null);
      if (!LP || typeof LP.attach !== 'function' || typeof LP.slashRibbon !== 'function' || typeof LP.sparks !== 'function') return null;
      return LP;
    } catch (e) { return null; }
  }
  /* v170(44508) — 스킬/ULT 전용 레벨 비례 VFX 계수 (Lv.1~2 0.52 → Lv.6+ 1.0→1.25) */
  function vfxK() { try { return (W && W._vfxLevelScale) ? W._vfxLevelScale() : 1; } catch (e) { return 1; } }
  function sak3d(opt) {
    try {
      const LP = lp3d(); const Fd = combatHolder(); const scene = Fd && Fd.scene;
      if (!LP || !scene) return false;
      opt = opt || {};
      const x = +opt.x || 0, y = opt.y == null ? 1.1 : +opt.y, z = +opt.z || 0;
      const col = SAK3D_COL[opt.pal] != null ? SAK3D_COL[opt.pal] : 0xffd45e;
      const lk = vfxK();
      const size = Math.max(0.4, (+opt.size || 3) * lk);
      const fx = String(opt.fx || '');
      const CNT = (n) => Math.max(1, Math.round(n * (0.5 + 0.5 * lk)));
      LP.attach(scene);
      if (SAK3D_SLASH[fx]) {
        const dir = (opt.rot != null ? +opt.rot : 0) + (opt.flip ? Math.PI : 0);
        LP.slashRibbon({ x: x, y: y - 0.15, z: z }, dir, { radius: Math.max(0.5, Math.min(4.5, size * 0.42)), width: Math.max(0.25, Math.min(1.2, size * 0.16)), arc: fx === 'slash_spin' ? 4.6 : 2.2, life: fx === 'slash_spin' ? 0.34 : 0.24, color: col, color2: 0xffffff, opacity: 0.88, levelK: lk });
        return true;
      }
      if (fx === 'critical_hit' || fx === 'hit_spark_heavy' || fx === 'hit_spark_light' || fx === 'impact_splash') {
        const heavy = fx === 'critical_hit' || fx === 'hit_spark_heavy';
        LP.sparks({ x: x, y: y, z: z }, { count: CNT(heavy ? 8 : 5), size: 0.16 * lk, power: heavy ? 1.2 : 1.05, life: 0.42, spread: 0.22, colors: [col, 0xffffff], levelK: lk });
        return true;
      }
      if (fx === 'ground_slam' || fx === 'ko_finisher') {
        try { const V14 = D.V144VFX; if (V14 && V14.shockwave) V14.shockwave(scene, x, z, { color: col, r0: 0.3, r1: Math.max(1.4, Math.min(6.5, size * 0.55)), life: 0.45, opacity: 0.85, y: 0.55 }); } catch (e) {}
        LP.sparks({ x: x, y: Math.max(0.5, y * 0.5), z: z }, { count: CNT(fx === 'ko_finisher' ? 12 : 8), size: 0.17 * lk, power: 1.25, life: 0.5, spread: 0.3, colors: [col, 0xffffff], levelK: lk });
        try { LP.smoke({ x: x, y: 0.25, z: z }, { count: Math.max(1, Math.round(3 * lk)), size: 0.34, power: 0.8, life: 0.75, spread: 0.3, levelK: lk }); } catch (e) {}
        return true;
      }
      if (fx === 'charge_aura' || fx === 'dash_burst') {
        LP.sparks({ x: x, y: y, z: z }, { count: CNT(fx === 'dash_burst' ? 6 : 5), size: 0.14 * lk, power: 1.0, life: 0.42, spread: 0.22, colors: fx === 'dash_burst' ? [0xd8c2a0, 0xffffff] : [col, 0xffffff], levelK: lk });
        return true;
      }
      LP.sparks({ x: x, y: y, z: z }, { count: CNT(5), size: 0.15 * lk, power: 1.05, life: 0.4, spread: 0.2, colors: [col, 0xffffff], levelK: lk });
      return true;
    } catch (e) { return false; }
  }
  /* v168: D.Sakuga.play 폴백 삭제 — 3D LowPolyVFX 단일 경로(2D 스프라이트 0). 미탑재 시 no-op. */
  function sak(opt) {
    try { sak3d(opt); } catch (e) {}
  }
  function burst(Fd, x, y, z, o) { try { if (Fd && Fd.fx && Fd.fx.burst) { const lk = vfxK(); o = o || {}; if (o.count != null) o.count = Math.max(1, Math.round(o.count * (0.5 + 0.5 * lk))); if (o.size != null) o.size = o.size * lk; if (o.lpSize == null) o.lpSize = Math.min(0.34, 0.24 * lk); o.levelK = lk; Fd.fx.burst(x, y, z, o); } } catch (e) {} }
  /* v144 — 궁극기 True-3D 연출(CPL.V144VFX): 3겹 볼륨 빛기둥 + 입체 십자 + 24fps 프랙탈 낙뢰 + 3D 아크 리본 + 사면체 파편 — 0.9~1.15초 선명 · 평면 링 0 */
  function ultVfx(Fd, cls, def, p, col) {
    try {
      const V14 = D.V144VFX;
      if (!V14 || !V14.ultimate || !Fd || !Fd.scene) return null;
      return V14.ultimate(Fd.scene, { cls: cls, x: p.x, z: p.z, facing: p.facing || 0, color: col, ko: def ? def.ko : '', levelK: vfxK() });
    } catch (e) { return null; }
  }
  function floatTxt(txt, x, y, z, col, big) { try { const H = combatHolder(); if (UI.floatTextWorld) UI.floatTextWorld(txt, x, y, z, col, H && H.cam, { big: !!big, dur: 0.95 }); } catch (e) {} }
  function rgbaOf(hex, a) { const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255; return 'rgba(' + r + ',' + g + ',' + b + ',' + a + ')'; }
  function ultOverlay(def, cls) {
    try {
      const el = document.getElementById('v143UltFx'); if (!el) return;
      el.style.setProperty('--v143-ultc', rgbaOf(clsColor(cls), 0.62));
      const nm = document.getElementById('v143UltName'); if (nm) nm.textContent = def.ko;
      el.classList.add('on');
      /* v148: 3단계 시네마틱(총 1.26s) — 시네마틱 바·이름은 0.95s 까지 (3D 여운·착지 포즈는 1.26s 까지) */
      later(0.95, () => { try { el.classList.remove('on'); } catch (e) {} });
    } catch (e) {}
  }

  /* ================================================================ 5) 발동 */
  function cast(slot) {
    const _mode = modeOf();
    if (_mode !== 'field' && _mode !== 'dungeon') return { ok: false, reason: 'mode' };
    const Fd = holder(); const h = Fd && Fd.hero;
    if (!h) return { ok: false, reason: 'mode' };
    let g; try { g = W.heroGear(); } catch (e) { g = null; } if (!g) return { ok: false, reason: 'gear' };
    const cls = g.cls || clsOf();
    const isUlt = slot === 'ult';
    const idx = isUlt ? -1 : (slot | 0);
    const def = isUlt ? ultDef(cls) : slotDef(cls, idx);
    const cd = isUlt ? ultCdOf(Fd) : cdOf(Fd, idx);
    if (cd > 0) return { ok: false, reason: 'cd', cd: +cd.toFixed(2), slot: slot };
    /* MP 부족 — 토스트 금지(버튼 dim + aria-disabled 로만 알린다) */
    if (mpNow() < def.mp - 1e-6) { try { syncHud(); } catch (e) {} return { ok: false, reason: 'mp', cost: def.mp, mp: Math.round(mpNow()), slot: slot }; }
    /* v151 (#66845): 던전 모드 — 광장 전용 경로 대신 던전 직접 타격·MP·쿨·3D 이펙트 라우팅 */
    if (_mode === 'dungeon') return castDungeon(Fd, h, g, cls, def, slot);
    if (idx === 0) return castSlot0(Fd, h, g, cls, def);
    /* 궁극기는 평타/스킬 모션을 끊고 즉시 발동(응답성) — 보조 스킬은 기존 규칙(공격 동작 중 거부) 유지 */
    if (h._atkT > 0 && !isUlt) return { ok: false, reason: 'attack_busy', slot: slot };
    return isUlt ? castUlt(Fd, h, g, cls, def) : castExtra(Fd, h, g, cls, def, idx);
  }

  /* 슬롯① — 기존 v105 래퍼(내부: hero.js starterFieldAction(sig) / v105 castPoolSkill)에 위임.
     MP 소모량만 이 스킬의 def.mp 로 바꿔 끼우고, 끝나면 쿨타임·모션을 v143 값으로 덮어쓴다. */
  function castSlot0(Fd, h, g, cls, def) {
    const inner = _innerHeroFieldSkill;
    if (typeof inner !== 'function') return { ok: false, reason: 'noimpl' };
    const oldCost = V.SKILL_MP_COST;
    let r;
    try { V.SKILL_MP_COST = def.mp; r = inner.call(W); }
    catch (e) { r = { ok: false, reason: 'error' }; }
    finally { V.SKILL_MP_COST = oldCost; }
    if (r && r.ok) {
      try { skillSfx(def.kind, cls, _wkOf(h)); } catch (eS) {}   /* v170(#70835): 슬롯① 시전 효과음 */
      setCd(Fd, 0, def.cd);
      Fd.skillName = def.ko;
      if (def.kind === 'sig') { try { Fd.skillShotT = 0.35; } catch (e) {} }
      applyMotion(h, def.motion, Math.max(0.35, h._atkT || 0.62));
      try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
      r.slot = 0; r.cd = def.cd; r.mpCost = def.mp;
    }
    return r || { ok: false };
  }

  function castExtra(Fd, h, g, cls, def, slot) {
    const p = Fd.player, kind = def.kind;
    const pal = def.pal || sakPal(cls);
    const col = clsColor(cls);
    spendMp(def.mp);
    try { skillSfx(kind, cls, _wkOf(h)); } catch (eS) {}   /* v170(#70835): 보조 스킬(②③) 시전 효과음 — 종류·클래스별 차별 */
    setCd(Fd, slot, def.cd);
    Fd.skillName = def.ko;
    try { W.faceNearestEnemy && W.faceNearestEnemy(5.5); } catch (e) {}
    const fwdx = Math.sin(p.facing), fwdz = Math.cos(p.facing);
    const scope = { g: g, skill: true, seen: new Set(), dmg: Math.round(g.atk * ((KIND[kind] || KIND.nova).mult || 2.2)) };
    let hits = 0;
    const impact = (shape, mul) => {
      try {
        if (mul != null) scope.dmg = Math.round(g.atk * mul);
        const r = W.resolveStarterImpact && W.resolveStarterImpact(scope, shape);
        if (r && r.count) hits += r.count;
      } catch (e) {}
    };
    let dur = 0.6;

    if (kind === 'dash') {
      dur = 0.42;
      impact({ kind: 'area', x: p.x, z: p.z, range: 2.6 });
      const dist = 4.2, nx = p.x + fwdx * dist, nz = p.z + fwdz * dist;
      p.vx += fwdx * 16; p.vz += fwdz * 16; Fd.dodgeT = 0.22; Fd.dodgeVX = fwdx * 16; Fd.dodgeVZ = fwdz * 16;
      impact({ kind: 'area', x: nx, z: nz, range: 3.4 });
      sak({ fx: 'dash_burst', x: p.x, y: 0.4, z: p.z, pal: 'stone_dust', size: 2.6, flip: fwdx < -0.08 });
      sak({ fx: 'slash_cross', x: nx, y: 1.2, z: nz, pal: pal, size: 4.2, flip: fwdx < -0.08 });
      burst(Fd, nx, 1.0, nz, { color: col, count: 22, speed: 3.4, up: 2.0, size: 0.3, life: 0.5, tex: 'star_08' });
      Fd.hitstop = Math.max(Fd.hitstop || 0, 0.05);
      applyMotion(h, def.motion, 0.36);
      h._atkT = 0.38;
    } else if (kind === 'nova') {
      dur = 0.62;
      impact({ kind: 'area', x: p.x, z: p.z, range: 4.4 });
      sak({ fx: 'ground_slam', x: p.x, y: 1.0, z: p.z, pal: pal, size: 5.4 });
      burst(Fd, p.x, 1.0, p.z, { color: col, count: 26, speed: 4.2, up: 2.2, size: 0.34, life: 0.55, tex: 'star_01' });
      Fd.hitstop = Math.max(Fd.hitstop || 0, 0.06); Fd.heroSquash = 0.6; Fd.heroSquashDir = -1;
      applyMotion(h, def.motion, dur);
      h._atkT = dur;
    } else if (kind === 'volley') {
      dur = 0.62;
      [2.4, 4.6, 6.8].forEach((d, k) => {
        const tx = p.x + fwdx * d, tz = p.z + fwdz * d;
        later(k * 0.09, () => {
          impact({ kind: 'area', x: tx, z: tz, range: 2.6 }, (KIND.volley.mult));
          sak({ fx: cls === 'ranger' ? 'thrust_pierce' : 'slash_rising', x: tx, y: 1.2, z: tz, pal: pal, size: 3.0 });
          burst(Fd, tx, 1.1, tz, { color: col, count: 14, speed: 2.8, up: 2.4, size: 0.3, life: 0.5, tex: 'star_06' });
        });
      });
      Fd.hitstop = Math.max(Fd.hitstop || 0, 0.05);
      applyMotion(h, def.motion, dur);
      h._atkT = dur;
    } else if (kind === 'heal') {
      dur = 0.6;
      const heal = Math.ceil((p.maxHp || 100) * 0.2); p.hp = Math.min(p.maxHp, p.hp + heal);
      impact({ kind: 'area', x: p.x, z: p.z, range: 3.6 });
      sak({ fx: 'charge_aura', x: p.x, y: 1.1, z: p.z, pal: 'impact_amber', size: 3.4, loop: true, dur: 0.7, fade: true });
      burst(Fd, p.x, 1.2, p.z, { color: 0xA8F2A0, count: 20, speed: 2.2, up: 2.8, size: 0.3, life: 0.7, tex: 'star_08' });
      floatTxt('+' + heal, p.x, 2.4, p.z, '#7CE86A', true);
      try { Sfx().rest && Sfx().rest(); } catch (e) {}
      applyMotion(h, def.motion, dur);
      h._atkT = dur;
    }

    Fd.kick = Math.max(Fd.kick || 0, 0.42);
    Fd.flashI = Math.max(Fd.flashI || 0, 0.26);
    if (hits > 0) {
      try { h._hitPunch = Math.max(h._hitPunch || 0, 0.16); h._hitPunchT = 0.12; } catch (e) {}
      try { Sfx().hit && Sfx().hit(true, 2, 'flesh', 3, W.audioWeaponKey ? W.audioWeaponKey(h) : ''); } catch (e) {}
    }
    try { Sfx().whoosh && Sfx().whoosh(2, W.audioWeaponKey ? W.audioWeaponKey(h) : ''); } catch (e) {}
    try { if (kind !== 'heal') { Sfx().ult && Sfx().ult(); Sfx().spell && Sfx().spell(); } } catch (e) {}
    floatTxt('★ ' + def.ko + '!', p.x, 2.2, p.z, '#ffe033', true);
    try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
    return { ok: true, slot: slot, skill: def.ko, kind: kind, cd: def.cd, mp: def.mp, motion: def.motion, hits: hits };
  }

  function castUlt(Fd, h, g, cls, def) {
    const p = Fd.player;
    const pal = def.pal || sakPal(cls);
    const col = clsColor(cls);
    const reduced = prefersReduced();
    spendMp(def.mp);
    Fd._v143UltCd = def.cd;
    try { skillSfx('ult', cls, _wkOf(h)); } catch (eS) {}   /* v170(#70835): ULT 시전 — 묵직한 폭발음(ult+thud+ultBoom) */
    Fd.skillName = def.ko;
    try { W.faceNearestEnemy && W.faceNearestEnemy(6.5); } catch (e) {}
    const fwdx = Math.sin(p.facing), fwdz = Math.cos(p.facing);
    const wave = (k) => {
      try {
        const sc = { g: g, skill: true, seen: new Set(), dmg: Math.round(g.atk * KIND.ult.mult * (k === 0 ? 1 : 0.32)) };
        if (W.resolveStarterImpact) W.resolveStarterImpact(sc, { kind: 'area', x: p.x + (k ? fwdx * 0.6 : 0), z: p.z + (k ? fwdz * 0.6 : 0), range: 5.5 });
      } catch (e) {}
    };
    /* v148 — 3단계 시네마틱(① 전조 0.38s → ② 폭발 0.15s + 히트스탑 0.08s → ③ 여운 홀드 0.65s = 1.26s) 모듈이 있으면 연출 전체를 위임 */
    const CV = D.V148ULT;
    if (CV && typeof CV.begin === 'function') {
      try {
        CV.begin({
          Fd: Fd, hero: h, gear: g, cls: cls, def: def, x: p.x, z: p.z, facing: p.facing || 0,
          color: col, pal: pal, reduced: reduced, wave: wave, sak: sak, burst: burst, floatTxt: floatTxt,
          ultOverlay: ultOverlay, applyMotion: applyMotion, later: later,
          weaponKey: (W.audioWeaponKey ? W.audioWeaponKey(h) : '')
        });
        try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
        return { ok: true, slot: 'ult', skill: def.ko, kind: 'ult', cd: def.cd, mp: def.mp, motion: def.motion, reduced: reduced, cinema: 148 };
      } catch (e) { /* 시네마틱 실패 시 레거시 경로로 폴백 */ }
    }
    /* 이하 레거시(단독 로드·시네마틱 모듈 미탑재 폴백) — 발동 연출 0.45s — 월드 슬로우 · 무적 0.4s · 카메라 줌 -12% · 시네마틱 바/비네트 · 전용 3D 모션 */
    Fd.slowmoT = Math.max(Fd.slowmoT || 0, 0.26);
    Fd.invulnT = Math.max(Fd.invulnT || 0, 0.4);
    Fd.hitstop = Math.max(Fd.hitstop || 0, 0.08);
    Fd.flashI = Math.max(Fd.flashI || 0, 0.5);
    Fd.kick = Math.max(Fd.kick || 0, 0.6);
    Fd.heroSquash = 0.7; Fd.heroSquashDir = -1;
    applyMotion(h, def.motion, 0.7);
    h._atkT = 0.7;
    ultOverlay(def, cls);
    /* v144 — 12직업 궁극기 전용 True-3D 이펙트를 월드 scene 에 0.9~1.2초간 표시(평면 링 0) */
    try { ultVfx(Fd, cls, def, p, col); } catch (e) {}
    if (!reduced) {
      try {
        const prev = Fd.camDist; const base = prev == null ? 13.6 : prev;
        Fd.camDist = Math.max(3.5, base * 0.88);
        later(0.34, () => { try { Fd.camDist = prev; } catch (e) {} });
      } catch (e) {}
    }
    wave(0);
    later(0.16, () => wave(1));
    later(0.32, () => wave(2));
    /* Layer B/C 대체 — Sakuga 스프라이트 + 파티클 (링 0개 원칙) */
    sak({ fx: 'ko_finisher', x: p.x, y: 1.1, z: p.z, pal: pal, size: 6.4 });
    sak({ fx: 'slash_cross', x: p.x + fwdx * 1.6, y: 1.2, z: p.z + fwdz * 1.6, pal: pal, size: 5.4, flip: fwdx < -0.08 });
    sak({ fx: 'ground_slam', x: p.x, y: 0.6, z: p.z, pal: pal, size: 6.8 });
    sak({ fx: 'critical_hit', x: p.x + fwdx * 1.2, y: 1.1, z: p.z + fwdz * 1.2, pal: 'impact_amber', size: 4.4 });
    burst(Fd, p.x, 1.0, p.z, { color: col, count: 34, speed: 5.0, up: 3.0, size: 0.36, life: 0.7, tex: 'star_01' });
    later(0.16, () => burst(Fd, p.x + fwdx * 1.4, 1.1, p.z + fwdz * 1.4, { color: 0xfff2c4, count: 22, speed: 4.4, up: 2.6, size: 0.32, life: 0.6, tex: 'star_06' }));
    later(0.32, () => burst(Fd, p.x, 0.9, p.z, { color: 0xffffff, count: 26, speed: 4.8, up: 2.4, size: 0.34, life: 0.6, tex: 'star_08' }));
    try { Sfx().ult && Sfx().ult(); Sfx().spell && Sfx().spell(); Sfx().whoosh && Sfx().whoosh(2, W.audioWeaponKey ? W.audioWeaponKey(h) : ''); } catch (e) {}
    /* 이름은 시네마틱 오버레이(#v143UltName) 한 곳에서만 — 월드 플로팅과 이중 표기하지 않는다 */
    try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
    return { ok: true, slot: 'ult', skill: def.ko, kind: 'ult', cd: def.cd, mp: def.mp, motion: def.motion, reduced: reduced };
  }

  /* ================================================================ 5-b) v151 (#66845): 던전 모드 스킬 라우팅
     기존 v143 cast/useUlt/tick 은 광장 Fd(W.field) 전용이라 mode-dungeon 에서 완전히 무시됐다.
     던전에서는 W.dungeonDealAoe 로 직접 타격(몹·보스) · MP 차감 · 쿨타임 · 3D 이펙트(V144·Sakuga·파티클) · 카메라 쉐이크까지 연결한다. */
  function dgAoe(x, z, r, dmg, opts) {
    try { return W.dungeonDealAoe ? W.dungeonDealAoe(x, z, r, dmg, opts || {}) : { mobs: 0, boss: false, total: 0 }; }
    catch (e) { return { mobs: 0, boss: false, total: 0 }; }
  }
  function castDungeon(G, h, g, cls, def, slot) {
    if (!G || G.state !== 'play' || !G.player || !G.scene) return { ok: false, reason: 'state' };
    const p = G.player;
    const isUlt = slot === 'ult';
    const pal = def.pal || sakPal(cls);
    const col = clsColor(cls);
    const atk = g.atk || 12;
    spendMp(def.mp);
    if (!isUlt) { try { skillSfx(def.kind, cls, _wkOf(h)); } catch (eS) {} }   /* v170(#70835): 던전 스킬(①~③) 시전 효과음 */
    if (isUlt) G._v143UltCd = def.cd; else setCd(G, slot | 0, def.cd);
    G.skillName = def.ko;
    try { W.faceNearestEnemy && W.faceNearestEnemy(isUlt ? 6.5 : 5.5); } catch (e) {}
    const fwdx = Math.sin(p.facing || 0), fwdz = Math.cos(p.facing || 0);
    if (isUlt) return castDungeonUlt(G, h, g, cls, def, pal, col, atk, fwdx, fwdz);
    let hits = 0, dur = 0.6;
    const hit = (x, z, r, mult, opts) => {
      const res = dgAoe(x, z, r, Math.max(1, Math.round(atk * mult)), opts || {});
      hits += (res.mobs || 0) + (res.boss ? 1 : 0);
      return res;
    };
    if (def.kind === 'sig') {
      dur = 0.55;
      const ranged = (cls === 'mage' || cls === 'witch' || cls === 'cleric');
      hit(p.x, p.z, ranged ? 6.0 : 5.2, KIND.sig.mult, { arc: 0.05, facing: p.facing || 0, color: col });
      sak({ fx: cls === 'barbarian' ? 'ground_slam' : (cls === 'mage' || cls === 'witch' || cls === 'cleric') ? 'slash_spin' : 'slash_cross', x: p.x + fwdx * 2.0, y: 1.3, z: p.z + fwdz * 2.0, pal: pal, size: 6.0 });
      sak({ fx: 'critical_hit', x: p.x + fwdx * 2.0, y: 1.6, z: p.z + fwdz * 2.0, pal: 'impact_amber', size: 4.2 });
      burst(G, p.x + fwdx * 2.0, 1.2, p.z + fwdz * 2.0, { color: col, count: 24, speed: 4.4, up: 2.8, size: 0.38, life: 0.6, tex: 'star' });
      G.camShake = Math.max(G.camShake || 0, 0.32);
      G.heroSquash = 0.6; G.heroReactT = 0.35; G.heroReactKind = 'victory';
    } else if (def.kind === 'dash') {
      dur = 0.42;
      hit(p.x, p.z, 2.6, KIND.dash.mult, { color: col });
      const dist = 4.2, nx = p.x + fwdx * dist, nz = p.z + fwdz * dist;
      if (G.canWalk && G.canWalk(nx, p.z)) p.x = nx;
      if (G.canWalk && G.canWalk(p.x, nz)) p.z = nz;
      G.dodgeT = Math.max(G.dodgeT || 0, 0.22);
      try { if (W.spawnDashGhost) W.spawnDashGhost('dungeon', 2); } catch (e) {}
      hit(p.x, p.z, 3.4, KIND.dash.mult, { color: col });
      sak({ fx: 'dash_burst', x: p.x, y: 0.4, z: p.z, pal: 'stone_dust', size: 2.6, flip: fwdx < -0.08 });
      sak({ fx: 'slash_cross', x: p.x + fwdx * 0.4, y: 1.2, z: p.z + fwdz * 0.4, pal: pal, size: 4.2, flip: fwdx < -0.08 });
      burst(G, p.x, 1.0, p.z, { color: col, count: 22, speed: 3.4, up: 2.0, size: 0.3, life: 0.5, tex: 'star_08' });
      G.hitstopT = Math.max(G.hitstopT || 0, 0.05);
      G.camShake = Math.max(G.camShake || 0, 0.28);
      G.heroSquash = 0.6; G.heroReactT = 0.25;
    } else if (def.kind === 'nova') {
      dur = 0.62;
      hit(p.x, p.z, 4.4, KIND.nova.mult, { color: col, knock: 1.8 });
      sak({ fx: 'ground_slam', x: p.x, y: 1.0, z: p.z, pal: pal, size: 5.4 });
      burst(G, p.x, 1.0, p.z, { color: col, count: 26, speed: 4.2, up: 2.2, size: 0.34, life: 0.55, tex: 'star_01' });
      G.hitstopT = Math.max(G.hitstopT || 0, 0.06);
      G.camShake = Math.max(G.camShake || 0, 0.42);
      G.heroSquash = 0.6; G.heroReactT = 0.4;
    } else if (def.kind === 'volley') {
      dur = 0.62;
      [2.4, 4.6, 6.8].forEach((d, k) => {
        const tx = p.x + fwdx * d, tz = p.z + fwdz * d;
        later(k * 0.09, () => {
          try { if (modeOf() !== 'dungeon' || W.dungeon !== G || G.state !== 'play') return; } catch (e) { return; }
          const res = dgAoe(tx, tz, 2.6, Math.max(1, Math.round(atk * KIND.volley.mult)), { color: col });
          hits += (res.mobs || 0) + (res.boss ? 1 : 0);
          sak({ fx: cls === 'ranger' ? 'thrust_pierce' : 'slash_rising', x: tx, y: 1.2, z: tz, pal: pal, size: 3.0 });
          burst(G, tx, 1.1, tz, { color: col, count: 14, speed: 2.8, up: 2.4, size: 0.3, life: 0.5, tex: 'star_06' });
        });
      });
      G.hitstopT = Math.max(G.hitstopT || 0, 0.05);
      G.camShake = Math.max(G.camShake || 0, 0.3);
      G.heroReactT = 0.35;
    } else if (def.kind === 'heal') {
      dur = 0.6;
      const heal = Math.ceil((p.maxHp || 100) * 0.2); p.hp = Math.min(p.maxHp, p.hp + heal);
      dgAoe(p.x, p.z, 3.6, 0, { knock: 1.6 });
      sak({ fx: 'charge_aura', x: p.x, y: 1.1, z: p.z, pal: 'impact_amber', size: 3.4, loop: true, dur: 0.7, fade: true });
      burst(G, p.x, 1.2, p.z, { color: 0xA8F2A0, count: 20, speed: 2.2, up: 2.8, size: 0.3, life: 0.7, tex: 'star_08' });
      floatTxt('+' + heal, p.x, 2.4, p.z, '#7CE86A', true);
      try { Sfx().rest && Sfx().rest(); } catch (e) {}
      G.heroReactT = 0.4; G.heroSquash = 0.5;
    }
    applyMotion(h, def.motion, dur);
    h._atkT = Math.max(h._atkT || 0, dur);
    if (hits > 0) {
      try { h._hitPunch = Math.max(h._hitPunch || 0, 0.16); h._hitPunchT = 0.12; } catch (e) {}
      try { Sfx().hit && Sfx().hit(true, 2, 'flesh', 3, W.audioWeaponKey ? W.audioWeaponKey(h) : ''); } catch (e) {}
    }
    try { Sfx().whoosh && Sfx().whoosh(2, W.audioWeaponKey ? W.audioWeaponKey(h) : ''); } catch (e) {}
    try { if (def.kind !== 'heal') { Sfx().ult && Sfx().ult(); Sfx().spell && Sfx().spell(); } } catch (e) {}
    try { if (D.game && D.game.settings && D.game.settings.vibration !== false && navigator.vibrate) navigator.vibrate(def.kind === 'dash' ? 14 : 24); } catch (e) {}
    floatTxt('★ ' + def.ko + '!', p.x, 2.2, p.z, '#ffe033', true);
    try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
    try { syncHud(); } catch (e) {}
    return { ok: true, slot: slot, skill: def.ko, kind: def.kind, cd: def.cd, mp: def.mp, motion: def.motion, hits: hits, mode: 'dungeon' };
  }
  function castDungeonUlt(G, h, g, cls, def, pal, col, atk, fwdx, fwdz) {
    const p = G.player;
    const reduced = prefersReduced();
    try { skillSfx('ult', cls, _wkOf(h)); } catch (eS) {}   /* v170(#70835): 던전 ULT 시전 — 묵직한 폭발음 */
    let accent = col; try { const C = D.V148ULT && D.V148ULT.CLS_CFG && D.V148ULT.CLS_CFG[cls]; if (C && C.accent != null) accent = C.accent; } catch (e) {}
    const dmgBase = Math.max(1, Math.round(atk * KIND.ult.mult));
    const wave = (k) => {
      try { if (modeOf() !== 'dungeon' || W.dungeon !== G || G.state !== 'play') return; } catch (e) { return; }
      const d = k === 0 ? dmgBase : Math.max(1, Math.round(dmgBase * 0.32));
      dgAoe(p.x + (k ? fwdx * 0.6 : 0), p.z + (k ? fwdz * 0.6 : 0), 5.5, d, { color: col });
    };
    G.dodgeT = Math.max(G.dodgeT || 0, 0.9);      /* 궁극기 무적 */
    G.hitstopT = Math.max(G.hitstopT || 0, 0.04);
    G.camShake = Math.max(G.camShake || 0, 0.35);
    G.heroSquash = 0.7; G.heroReactT = 0.5; G.heroReactKind = 'victory';
    applyMotion(h, def.motion, 0.7); h._atkT = Math.max(h._atkT || 0, 0.75);
    ultOverlay(def, cls);
    wave(0);
    const impactAt = 0.38;
    later(impactAt, () => {
      try { if (modeOf() !== 'dungeon' || W.dungeon !== G || G.state !== 'play') return; } catch (e) { return; }
      G.hitstopT = Math.max(G.hitstopT || 0, 0.08);
      G.camShake = Math.max(G.camShake || 0, 0.8);
      try {
        const V = D.V144VFX;
        if (V && G.scene) {
          if (typeof V.ultimate === 'function') V.ultimate(G.scene, { cls: cls, x: p.x, z: p.z, facing: p.facing || 0, color: col, ko: def.ko || '', life: 0.86, levelK: vfxK() });
          if (typeof V.shockwave === 'function') V.shockwave(G.scene, p.x, p.z, { color: accent, r0: 0.5, r1: 5.2 * vfxK(), life: 0.5, y: 0.5 });
          if (typeof V.createSparkBurst === 'function') { V.createSparkBurst({ x: p.x, y: 1.0, z: p.z, scene: G.scene }, accent, 20); }
          if (typeof V.strike === 'function' && (cls === 'knight' || cls === 'paladin' || cls === 'witch' || cls === 'cleric')) {
            V.strike(G.scene, { x: p.x + 1.8, y: 9.4, z: p.z + fwdz * 0.6 }, { x: p.x + 1.8, y: 0.2, z: p.z + fwdz * 0.6 }, { color: accent, width: 0.3, amp: 0.2, life: 0.3, seed: 411 });
            V.strike(G.scene, { x: p.x - 1.8, y: 9.4, z: p.z - fwdz * 0.6 }, { x: p.x - 1.8, y: 0.2, z: p.z - fwdz * 0.6 }, { color: 0xfff4c2, width: 0.26, amp: 0.2, life: 0.26, seed: 523 });
          }
        }
      } catch (e) {}
      sak({ fx: 'ko_finisher', x: p.x, y: 1.1, z: p.z, pal: pal, size: 7.0 });
      sak({ fx: 'ground_slam', x: p.x, y: 0.6, z: p.z, pal: pal, size: 6.8 });
      sak({ fx: 'slash_cross', x: p.x + fwdx * 1.6, y: 1.2, z: p.z + fwdz * 1.6, pal: pal, size: 5.4, flip: fwdx < -0.08 });
      sak({ fx: 'critical_hit', x: p.x + fwdx * 1.2, y: 1.1, z: p.z + fwdz * 1.2, pal: 'impact_amber', size: 4.4 });
      burst(G, p.x, 1.0, p.z, { color: col, count: 34, speed: 5.0, up: 3.0, size: 0.36, life: 0.7, tex: 'star_01' });
      burst(G, p.x + fwdx * 1.4, 1.1, p.z + fwdz * 1.4, { color: 0xfff2c4, count: 22, speed: 4.4, up: 2.6, size: 0.32, life: 0.6, tex: 'star_06' });
      try { Sfx().hit && Sfx().hit(true, 3, 'flesh', 3); Sfx().thud && Sfx().thud(); } catch (e) {}
      try { if (navigator.vibrate && D.game && D.game.settings && D.game.settings.vibration !== false) navigator.vibrate([24, 30, 46]); } catch (e) {}
    });
    later(impactAt + 0.02, () => wave(1));
    later(impactAt + 0.10, () => wave(2));
    try { Sfx().spell && Sfx().spell(); } catch (e) {}
    try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
    try { syncHud(); } catch (e) {}
    return { ok: true, slot: 'ult', skill: def.ko, kind: 'ult', cd: def.cd, mp: def.mp, motion: def.motion, reduced: reduced, cinema: 151, mode: 'dungeon' };
  }

  /* ================================================================ 6) HUD 동기화 */
  const HUD = [
    { btn: 'btnSkill', cd: 'skillCdTxt', cost: 'skillMpCost', slot: 0 },
    { btn: 'btnSkill2', cd: 'skillCdTxt2', cost: 'skillMpCost2', slot: 1 },
    { btn: 'btnSkill3', cd: 'skillCdTxt3', cost: 'skillMpCost3', slot: 2 }
  ];
  function setTxt(el, v) { if (el && el.textContent !== v) el.textContent = v; }
  function setVar(el, k, v) { try { if (el && el.style && el.style.getPropertyValue(k) !== v) el.style.setProperty(k, v); } catch (e) {} }
  function toggle(el, c, on) { try { if (el && el.classList.contains(c) !== !!on) el.classList.toggle(c, !!on); } catch (e) {} }

  function syncHud() {
    try {
      const cls = clsOf(); const _mode = modeOf(); const Fd = (_mode === 'dungeon') ? (W.dungeon || null) : W.field; const inField = !!(_mode === 'field' || _mode === 'dungeon');
      const mp = mpNow();
      for (let i = 0; i < HUD.length; i++) {
        const cfg = HUD[i]; const btn = document.getElementById(cfg.btn); if (!btn) continue;
        const def = slotDef(cls, cfg.slot);
        const label = def.ko + ' · 길게 눌러 스킬 편성';
        if (btn.getAttribute('aria-label') !== label) { btn.setAttribute('aria-label', label); btn.title = def.ko; }
        /* v161 병렬4: 48슬롯 고유 인라인 SVG (D.V161SkillIcons) 우선 — 없으면 기존 치비 PNG 폴백 */
        var _v161ico = (D.V161SkillIcons && D.V161SkillIcons.cssUrl) ? D.V161SkillIcons.cssUrl(cls, def.kind) : null;
        setVar(btn, '--v143-ico', _v161ico || ('url("' + CHIBI + def.icon + '.png' + VER + '")'));
        const cd = (Fd && inField) ? cdOf(Fd, cfg.slot) : 0;
        const ready = cd <= 0;
        const mpOk = mp >= def.mp - 1e-6;
        toggle(btn, 'ready', ready);
        toggle(btn, 'lowmp', ready && !mpOk);
        btn.setAttribute('aria-disabled', (ready && mpOk) ? 'false' : 'true');
        const pct = Math.round(clamp(1 - cd / Math.max(0.1, def.cd), 0, 1) * 100);
        setVar(btn, '--gds-cd', (100 - pct) + '%');
        setTxt(document.getElementById(cfg.cd), ready ? '' : String(Math.ceil(cd)));
        const costEl = document.getElementById(cfg.cost);
        if (costEl) { setTxt(costEl, 'MP ' + def.mp); toggle(costEl, 'short', !mpOk); }
        /* v151: 던전 슬롯① 쿨 부채꼴 — v92 의 던전 고정 6초 나눗셈 대신 실제 쿨(def.cd) 기준으로 덮어쓴다 */
        if (cfg.slot === 0 && _mode === 'dungeon') { const sf = document.getElementById('skillFill'); if (sf) sf.style.width = pct + '%'; }
      }
      const ub = document.getElementById('btnUlt');
      if (ub) {
        const ud = ultDef(cls);
        const ulabel = ud.ko + ' · 궁극기 (MP 가득 시 발동)';
        if (ub.getAttribute('aria-label') !== ulabel) { ub.setAttribute('aria-label', ulabel); ub.title = ud.ko; }
        var _v161ultIco = (D.V161SkillIcons && D.V161SkillIcons.cssUrl) ? D.V161SkillIcons.cssUrl(cls, 'ult') : null;
        setVar(ub, '--v143-ico', _v161ultIco || ('url("' + CHIBI + ud.icon + '.png' + VER + '")'));
        const ucd = (Fd && inField) ? ultCdOf(Fd) : 0;
        const charged = mp >= ud.mp - 1e-6;
        const uReady = ucd <= 0 && charged;
        toggle(ub, 'ready', uReady);
        toggle(ub, 'lowmp', ucd <= 0 && !charged);
        ub.setAttribute('aria-disabled', uReady ? 'false' : 'true');
        const upct = Math.round(clamp(1 - ucd / Math.max(0.1, ud.cd), 0, 1) * 100);
        setVar(ub, '--gds-cd', (100 - upct) + '%');
        setVar(ub, '--v143-charge', Math.round(clamp(mp / Math.max(1, mpMax()), 0, 1) * 100) + '%');
        setTxt(document.getElementById('ultCdTxt'), ucd > 0 ? String(Math.ceil(ucd)) : '');
        const ut = document.getElementById('ultTag'); if (ut) toggle(ut, 'short', !charged);
      }
    } catch (e) {}
  }

  /* ================================================================ 7) 프레임 tick (쿨 감산 · 지연 큐 · HUD) */
  let _syncT = 0;
  function tick(dt) {
    dt = Math.min(0.06, dt || 0.016);
    /* v148 — 궁극기 3단계 시네마틱 타임라인(전조 → 폭발 → 여운) 진행 */
    try { const C148 = D.V148ULT; if (C148 && C148.update && !C148.hold) C148.update(dt); } catch (e) {}
    /* v144 — 필드에서도 궁극기 True-3D 연출(빛기둥·십자·낙뢰·아크·파편)이 0.9~1.2초 진행·페이드·정리되도록 매 프레임 갱신 */
    try { const V14 = D.V144VFX; if (V14 && V14.update) V14.update(dt); } catch (e) {}
    const _tickMode = modeOf();
    const Fd = (_tickMode === 'dungeon') ? W.dungeon : W.field;
    if (Fd && (_tickMode === 'field' || _tickMode === 'dungeon')) {
      const cds = cdsArr(Fd);
      for (let i = 1; i < 3; i++) if (cds[i] > 0) cds[i] = Math.max(0, cds[i] - dt);
      if (Fd._v143UltCd > 0) Fd._v143UltCd = Math.max(0, Fd._v143UltCd - dt);
    }
    for (let i = Q.length - 1; i >= 0; i--) {
      const q = Q[i]; q.t -= dt;
      if (q.t <= 0) { Q.splice(i, 1); try { q.fn(); } catch (e) {} }
    }
    _syncT -= dt;
    if (_syncT <= 0) { _syncT = 0.1; try { syncHud(); } catch (e) {} }
  }

  /* ================================================================ 8) 스킬 편성 시트 */
  let _sheetSlot = 0;
  function assignSlot(slot, id) {
    const cls = clsOf(); if (!validKind(cls, id)) return false;
    const arr = heroSkills(cls).slice();
    const prev = arr[slot]; const ex = arr.indexOf(id);
    arr[slot] = id;
    if (ex >= 0 && ex !== slot) arr[ex] = prev; /* 중복 선택 = 자리 교체 */
    const h = D.game.hero; h.skills = arr; h._v143Skills = null;
    heroSkills(cls);
    try { D.save && D.save(); } catch (e) {}
    try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
    try { renderSheet(); } catch (e) {}
    try { Sfx().uiConfirm && Sfx().uiConfirm(); } catch (e) {}
    return true;
  }
  function renderSheet() {
    const el = document.getElementById('v143SkillSheet'); if (!el || !el.classList.contains('open')) return;
    const cls = clsOf(); const cd = (D.HERO_CLASSES && D.HERO_CLASSES[cls]) || { ko: '모험가' };
    const arr = heroSkills(cls); const kinds = poolKinds(cls); const ud = ultDef(cls);
    let html = '<div class="v143-ss-card"><div class="v143-ss-head"><b>' + esc(cd.ko || '모험가') + ' 스킬 편성</b><button type="button" class="v143-ss-close" data-v143-close aria-label="닫기"><svg class="v162-gl v162-gl-close" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg></button></div>' +
      '<p class="v143-ss-sub">슬롯 ①②③ 에 액티브 스킬을 배치하세요. 스킬마다 MP 소모·쿨타임이 다릅니다. 같은 스킬을 고르면 자리가 바뀝니다.</p>';
    for (let i = 0; i < 3; i++) {
      const cur = slotDef(cls, i);
      html += '<div class="v143-ss-row" data-v143-row="' + i + '"><div class="v143-ss-rowh"><span class="v143-ss-badge">' + ['①', '②', '③'][i] + '</span><b>' + esc(cur.ko) + '</b><small>MP ' + cur.mp + ' · 쿨 ' + cur.cd + '초</small></div><div class="v143-ss-opts">';
      for (let k = 0; k < kinds.length; k++) {
        const d = makeDef(cls, kinds[k], i);
        html += '<button type="button" class="v143-ss-opt' + (arr[i] === kinds[k] ? ' on' : '') + '" data-v143-slot="' + i + '" data-v143-kind="' + kinds[k] + '"><img src="' + (((D.V161SkillIcons && D.V161SkillIcons.src) ? D.V161SkillIcons.src(cls, d.kind) : null) || (CHIBI + d.icon + '.png' + VER)) + '" alt=""><span class="t"><b>' + esc(d.ko) + '</b><small>MP ' + d.mp + ' · ' + d.cd + '초</small></span></button>';
      }
      html += '</div><p class="v143-ss-desc">' + esc(cur.desc || '') + '</p></div>';
    }
    html += '<div class="v143-ss-row ult"><div class="v143-ss-rowh"><span class="v143-ss-badge">ULT</span><b>' + esc(ud.ko) + '</b><small>MP ' + ud.mp + ' (가득) · 쿨 ' + ud.cd + '초</small></div><p class="v143-ss-desc">' + esc(ud.desc || '') + ' — 궁극기는 클래스 전용으로 고정됩니다.</p></div></div>';
    el.innerHTML = html;
  }
  function openSheet(slot) {
    let el = document.getElementById('v143SkillSheet');
    if (!el) {
      el = document.createElement('div'); el.id = 'v143SkillSheet'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el);
      el.addEventListener('pointerdown', (e) => {
        if (e.target === el || (e.target.closest && e.target.closest('[data-v143-close]'))) { e.preventDefault(); closeSheet(); return; }
        const b = e.target.closest && e.target.closest('[data-v143-kind]');
        if (b) { e.preventDefault(); e.stopPropagation(); _sheetSlot = +b.getAttribute('data-v143-slot') || 0; assignSlot(_sheetSlot, b.getAttribute('data-v143-kind')); }
      });
    }
    _sheetSlot = (slot === 'ult') ? 0 : ((slot | 0) % 3);
    el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
    renderSheet();
    try { Sfx().uiOpen && Sfx().uiOpen(); } catch (e) {}
  }
  function closeSheet() { const el = document.getElementById('v143SkillSheet'); if (el) { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); } }

  /* ================================================================ 9) 버튼 바인딩 · 부팅 */
  function bindSlotBtn(btn, slot) {
    if (!btn || btn._v143bound) return; btn._v143bound = 1;
    let hold = null, longPress = false;
    const cancel = () => { if (hold) { clearTimeout(hold); hold = null; } };
    btn.addEventListener('pointerdown', (e) => {
      if (!D.app || (D.app.mode !== 'field' && D.app.mode !== 'dungeon')) return;
      e.preventDefault(); e.stopPropagation();
      try { Sfx().unlock && Sfx().unlock(); } catch (er) {}
      longPress = false; cancel();
      try { btn.setPointerCapture(e.pointerId); } catch (er) {}
      hold = setTimeout(() => { hold = null; longPress = true; openSheet(slot); }, 420);
    }, true);
    btn.addEventListener('pointerup', (e) => {
      e.preventDefault(); e.stopPropagation(); cancel();
      if (longPress) { longPress = false; return; }
      try { Sfx().click && Sfx().click(); } catch (er) {}
      if (D.app && (D.app.mode === 'field' || D.app.mode === 'dungeon')) {
        try { cast(slot); } catch (er) {}
        try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (er) {}
      }
    }, true);
    btn.addEventListener('pointercancel', cancel, true);
    btn.addEventListener('lostpointercapture', cancel, true);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  function init() {
    try { bindSlotBtn(document.getElementById('btnSkill2'), 1); } catch (e) {}
    try { bindSlotBtn(document.getElementById('btnSkill3'), 2); } catch (e) {}
    try { bindSlotBtn(document.getElementById('btnUlt'), 'ult'); } catch (e) {}
    /* v105 퀵슬롯 버튼 → 원형 버튼 규격(v9-roundbtn · 게이트 CIRC)으로 런타임 승격 (v105 무접촉) */
    try { const qs = document.querySelectorAll('#v105Quick .v105-qslot'); for (let i = 0; i < qs.length; i++) qs[i].classList.add('v9-roundbtn'); } catch (e) {}
    try { heroSkills(clsOf()); } catch (e) {}
    try { syncHud(); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  setTimeout(init, 300); setTimeout(init, 1200); setTimeout(init, 2400);

  /* ================================================================ 10) 기존 훅 래핑 (무접촉 런타임) */
  /* ① 필드 스킬 = 슬롯① */
  const _innerHeroFieldSkill = W.heroFieldSkill;
  try {
    W.heroFieldSkill = function () {
      try { return cast(0); } catch (e) { try { console.warn('[v143 skill]', e); } catch (er) {} return { ok: false }; }
    };
    if (_innerHeroFieldSkill) W.heroFieldSkill._v143 = 1;
  } catch (e) {}

  /* ①-b v151 (#66845): 던전 스킬 버튼(① · R키) → v143 cast(0) (슬롯① def 기준 MP·쿨·모션·3D 이펙트) */
  try {
    const _innerDgSkill = W.dungeonForceSkill;
    W.dungeonForceSkill = function () {
      try {
        if (D.app && D.app.mode === 'dungeon') return cast(0);
        return _innerDgSkill ? _innerDgSkill.apply(this, arguments) : { ok: false, reason: 'mode' };
      } catch (e) { return { ok: false, reason: 'error' }; }
    };
    W.dungeonForceSkill._v143 = 1;
  } catch (e) {}

  /* ② 장착 스킬 이름/쿨 = 슬롯① 기준 (v105 래퍼 위) */
  try {
    const _hg = W.heroGear;
    if (_hg) W.heroGear = function () {
      const g = _hg.apply(this, arguments);
      try { if (g && g.cls) { const d = slotDef(g.cls, 0); g.skill = d.ko; g.skillDesc = d.desc; g.skillCd = d.cd; g.skillId = d.id; g.skillKind = d.kind; g.ult = ultDef(g.cls).ko; } } catch (e) {}
      return g;
    };
  } catch (e) {}

  /* ③ HUD 갱신 훅 */
  try {
    const _uhs = UI.updateHeroStatus;
    if (_uhs) UI.updateHeroStatus = function () { const r = _uhs.apply(this, arguments); try { syncHud(); } catch (e) {} return r; };
  } catch (e) {}

  /* ④ 프레임 훅 (v105 tick 뒤) */
  try {
    const _ue = UI.updateEmotes;
    if (_ue) UI.updateEmotes = function (dt) { const r = _ue.apply(this, arguments); try { tick(dt || 0.016); } catch (e) {} return r; };
  } catch (e) {}

  /* ⑤ v105 스킬 교체(단일 슬롯) → 슬롯① 편성으로 연결 */
  try {
    if (typeof V.equipSkill === 'function' && !V.equipSkill._v143) {
      const _eq = V.equipSkill;
      V.equipSkill = function (id) { const cls = clsOf(); if (!validKind(cls, id)) return _eq.apply(this, arguments); return assignSlot(0, id); };
      V.equipSkill._v143 = 1;
    }
  } catch (e) {}
  try { V.openSkillSheet = openSheet; V.closeSkillSheet = closeSheet; } catch (e) {}

  /* ⑥ 레이디얼 '스킬 교체'(v105 #v105RadialSwap) → 3슬롯 편성 시트로 가로채기 */
  try {
    document.addEventListener('click', function (e) {
      try {
        const t = e.target && e.target.closest && e.target.closest('#v105RadialSwap');
        if (!t) return;
        e.preventDefault(); e.stopImmediatePropagation();
        const w = document.getElementById('v101Radial');
        if (w) { w.classList.remove('on', 'fan'); w.setAttribute('aria-hidden', 'true'); }
        openSheet(0);
      } catch (er) {}
    }, true);
  } catch (e) {}

  /* ================================================================ 11) 공개 API (검증/QA) */
  V143.version = 143;
  V143.skillSfx = skillSfx;   /* v170(#70835): 회피(heroFieldDodge·dungeonDodge) 등 외부에서도 같은 스킬 SFX 디스패처 사용 */
  V143.KIND = KIND;
  V143.SKILLS = CLASS_SKILLS;
  V143.DEFAULTS = DEFAULT_SLOTS;
  V143.slots = function (cls) { return heroSkills(cls || clsOf()).slice(); };
  V143.slotDef = function (cls, i) { return slotDef(cls || clsOf(), i); };
  V143.ultDef = function (cls) { return ultDef(cls || clsOf()); };
  V143.poolKinds = poolKinds;
  V143.loadoutIcons = LOADOUT_ICONS;          /* v171(#71142): 무기 계열 · 직업별 스킬/ULT 아이콘 매칭표 */
  V143.weaponFamilyByClass = WEAPON_FAMILY_BY_CLASS;
  V143.weaponFamily = weaponFamily;           /* 현재 장착 무기(equip.weapon) + 직업으로 계열 판정 */
  V143.equippedWeapon = equippedWeaponId;
  V143.cast = cast;
  V143.assign = assignSlot;
  V143.openSheet = openSheet;
  V143.closeSheet = closeSheet;
  V143.syncHud = syncHud;
  V143.tick = tick;
  V143.sak3d = sak3d;   /* v167 QA 훅 — Sakuga 2D → LowPolyVFX 3D 라우팅 단일 검증점 */
  V143.state = function () {
    const cls = clsOf(); const _stMode = modeOf(); const Fd = (_stMode === 'dungeon') ? (W.dungeon || null) : W.field;
    return {
      mode: _stMode, cls: cls, slots: heroSkills(cls).slice(),
      cds: Fd ? [cdOf(Fd, 0), cdOf(Fd, 1), cdOf(Fd, 2)].map((v) => +v.toFixed(2)) : [0, 0, 0],
      ultCd: Fd ? +ultCdOf(Fd).toFixed(2) : 0,
      mp: Math.round(mpNow()), maxMp: Math.round(mpMax()),
      ult: ultDef(cls).ko,
      defs: [0, 1, 2].map((i) => { const d = slotDef(cls, i); return { ko: d.ko, kind: d.kind, mp: d.mp, cd: d.cd, motion: d.motion, icon: d.icon }; }),
      ultDef: (function () { const u = ultDef(cls); return { ko: u.ko, mp: u.mp, cd: u.cd, motion: u.motion, icon: u.icon }; })()
    };
  };
  try { window.FANTASY = window.FANTASY || {}; window.FANTASY.api = window.FANTASY.api || {}; window.FANTASY.api.v143 = V143.state; } catch (e) {}

})(window.CPL);
