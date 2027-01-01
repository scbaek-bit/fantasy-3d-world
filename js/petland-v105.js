/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v10.5 — ?v=106
   ① 전투 퀵슬롯 (회복 물약 HP+50 · 펫 간식 · 수호 부적) — 1탭 즉시 사용
   ② 액티브 스킬 자유 교체 (직업별 액티브 3종 풀 → HUD 버튼/쿨타임 즉시 연동)
   ③ RPG 정석 드랍 — 발밑 원형 분산 → 2회 바운스 포물선 → 등급별 빛기둥 → 자석 흡입 → 합산 팝 + 반음 SFX
   ④ 채팅 3D 머리 위 말풍선 + 좌측 미니 채팅 피드 + 같은 Wi-Fi TURN 릴레이/restartIce */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, THREE = window.THREE;
const V = D.V105 = D.V105 || {};
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const Sfx = () => window.GameAudio || {};

/* ================================================================ 0) 재고 (세이브 호환: 없으면 기본값 보충) */
V.potions = function(){ const g = D.game; if (!g) return 0; if (typeof g.potions !== 'number') g.potions = 5; return g.potions; };
V.charms = function(){ const g = D.game; if (!g) return 0; if (typeof g.charms !== 'number') g.charms = 2; return g.charms; };
V.snacks = function(){ const g = D.game; return g && g.snacks ? g.snacks : 0; };
/* v142: MP(마력) — 저장 스키마를 건드리지 않는다.
   hero.mp / hero.maxMp 가 실제 세이브에 있으면 그 값을 쓰고, 없으면 런타임 기본값(V._mp, 세션 한정)을 쓴다.
   스킬 사용 시 SKILL_MP_COST 만큼 소모 · 시간 경과로 자연 회복(MP_REGEN/s) · 파란 물약(useMpPotion)으로 즉시 회복 */
V.MP_MAX = 60; V.SKILL_MP_COST = 20; V.MP_REGEN = 6; V.MP_POTION_HEAL = 30; V.MP_POTION_DEFAULT = 2;
V.maxMp = function(){ try { const h = D.game && D.game.hero; if (h && typeof h.maxMp === 'number' && h.maxMp > 0 && isFinite(h.maxMp)) return Math.round(h.maxMp); } catch (e) {} return V.MP_MAX; };
V.mp = function(){ try { const h = D.game && D.game.hero; if (h && typeof h.mp === 'number' && isFinite(h.mp)) return Math.max(0, Math.min(V.maxMp(), h.mp)); } catch (e) {} if (V._mp == null) V._mp = V.maxMp(); return Math.max(0, Math.min(V.maxMp(), V._mp)); };
V.setMp = function(v){ const n = Math.max(0, Math.min(V.maxMp(), +v || 0)); try { const h = D.game && D.game.hero; if (h && typeof h.mp === 'number') { h.mp = n; return n; } } catch (e) {} V._mp = n; return n; };
V.addMp = function(n){ return V.setMp(V.mp() + (+n || 0)); };
V.mpPotions = function(){ try { const g = D.game; if (g && typeof g.mpPotions === 'number' && isFinite(g.mpPotions)) return Math.max(0, g.mpPotions); } catch (e) {} if (V._mpPot == null) V._mpPot = V.MP_POTION_DEFAULT; return V._mpPot; };
V.setMpPotions = function(n){ n = Math.max(0, Math.round(+n || 0)); try { const g = D.game; if (g && typeof g.mpPotions === 'number') { g.mpPotions = n; return n; } } catch (e) {} V._mpPot = n; return n; };

function combatState(){
  const mode = D.app && D.app.mode;
  if (mode === 'field' && W.field && W.field.player) return { mode, holder: W.field, p: W.field.player, cam: W.field.cam, fx: W.field.fx };
  if (mode === 'dungeon' && W.dungeon && W.dungeon.player) return { mode, holder: W.dungeon, p: W.dungeon.player, cam: W.dungeon.cam, fx: W.dungeon.fx };
  return null;
}
let _saveTimer = 0;
function saveSoon(){ if (_saveTimer) return; _saveTimer = setTimeout(() => { _saveTimer = 0; try { D.save && D.save(); } catch (e) {} }, 700); }
function toast(msg, kind){ try { UI.toast && UI.toast(msg, kind || 'good'); } catch (e) {} }

/* ================================================================ 1) 전투 퀵슬롯 */
V._potCd = 0; V._potCdMax = 1.0; V._snackCd = 0; V._snackCdMax = 0.8; V._mpCd = 0; V._mpCdMax = 0.6; V.charmT = 0;
/* v122(#59878): 접기/펼치기 — 접힘(기본)=슬림 [물약 아이콘 + ⌃] 컴팩트 토글 1개 · 펼침=하단 HP 바 바로 위 가로 3칸 · 마지막 상태 localStorage 저장 */
const QS_OPEN_KEY = 'cpl-v122-qslot-open';
V.quickOpen = function(){ try { return localStorage.getItem(QS_OPEN_KEY) === '1'; } catch (e) { return false; } };
V.applyQuickOpen = function(){
  const el = document.getElementById('v105Quick'); if (!el) return;
  const o = V.quickOpen(); el.classList.toggle('open', o);
  const t = el.querySelector('#v105QToggle');
  if (t) { t.setAttribute('aria-expanded', o ? 'true' : 'false'); t.setAttribute('aria-label', o ? '전투 퀵슬롯 접기' : '전투 퀵슬롯 펼치기'); }
};
V.setQuickOpen = function(v){ try { localStorage.setItem(QS_OPEN_KEY, v ? '1' : '0'); } catch (e) {} V.applyQuickOpen(); if (v) V.refreshQuickBar(); };
V.toggleQuick = function(){ V.setQuickOpen(!V.quickOpen()); try { Sfx().click && Sfx().click(); } catch (e) {} };
function buildQuickBar(){
  if (document.getElementById('v105Quick')) return;
  const el = document.createElement('div'); el.id = 'v105Quick'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', '전투 퀵슬롯');
  el.innerHTML =
    '<div class="v105-qlist" id="v105QList">' +
      '<button type="button" class="v105-qslot" id="v105Qpotion" aria-label="회복 물약 즉시 사용 (HP +50)"><i class="v105-qcd"></i><img src="assets/icons/chibi/128/potion.png?v=166" alt="" draggable="false"><b class="v105-qn" id="v105QpN">×5</b><span class="v105-ql">물약</span></button>' +
      '<button type="button" class="v105-qslot" id="v105Qsnack" aria-label="펫 간식 주기"><i class="v105-qcd"></i><img src="assets/icons/chibi/128/snack.png?v=166" alt="" draggable="false"><b class="v105-qn" id="v105QsN">×0</b><span class="v105-ql">간식</span></button>' +
      '<button type="button" class="v105-qslot" id="v105Qmp" aria-label="마력 물약 즉시 사용 (MP +30)"><i class="v105-qcd"></i><img src="assets/icons/chibi/128/mp_potion.png?v=166" alt="" draggable="false"><b class="v105-qn" id="v105QmN">×0</b><span class="v105-ql">마력</span><span class="v105-qbuff" id="v105QmBuff"></span></button>' +
    '</div>' +
    '<button type="button" class="v105-qtoggle" id="v105QToggle" aria-label="전투 퀵슬롯 펼치기" aria-expanded="false" aria-controls="v105QList">' +
      '<img src="assets/icons/chibi/128/potion.png?v=166" alt="" draggable="false">' +
      '<svg class="v105-qchev" viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 6 8 10.8 12.8 6"/></svg>' +
    '</button>';
  document.body.appendChild(el);
  const bind = (id, fn) => { const b = el.querySelector(id); if (b) b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); try { Sfx().unlock && Sfx().unlock(); } catch (er) {} fn(); }); };
  bind('#v105Qpotion', () => V.usePotion());
  bind('#v105Qsnack', () => V.useSnack());
  bind('#v105Qmp', () => V.useMpPotion());
  bind('#v105QToggle', () => V.toggleQuick());
  V.applyQuickOpen();
  V.refreshQuickBar(true);
}
V.refreshQuickBar = function(force){
  const g = D.game; if (!g) return;
  const qp = $('#v105QpN'), qs = $('#v105QsN'), qm = $('#v105QmN');
  const pot = V.potions(), sn = V.snacks()
  if (qp) qp.textContent = '×' + pot;
  if (qs) qs.textContent = '×' + sn;
  if (qm) qm.textContent = '×' + V.mpPotions();
  const bp = $('#v105Qpotion'), bs = $('#v105Qsnack'), bm = $('#v105Qmp');
  if (bp) { bp.classList.toggle('empty', pot <= 0); bp.classList.toggle('cool', V._potCd > 0); bp.style.setProperty('--p', String(Math.round((V._potCd / V._potCdMax) * 100))); }
  if (bs) { bs.classList.toggle('empty', sn <= 0); bs.classList.toggle('cool', V._snackCd > 0); bs.style.setProperty('--p', String(Math.round((V._snackCd / V._snackCdMax) * 100))); }
  if (bm) { bm.classList.toggle('empty', V.mpPotions() <= 0); bm.classList.toggle('cool', V._mpCd > 0); bm.style.setProperty('--p', String(Math.round((V._mpCd / V._mpCdMax) * 100))); const mb = $('#v105QmBuff'); if (mb) mb.textContent = ''; }
};

V.usePotion = function(){
  const cs = combatState(); if (!cs) return { ok: false, reason: 'mode' };
  const g = D.game; const have = V.potions();
  if (have <= 0) { toast('회복 물약이 없어요 — 몬스터·바위를 쓰러뜨려 드롭을 주워 보세요!', 'warn'); try { Sfx().error && Sfx().error(); } catch (e) {} return { ok: false, reason: 'empty' }; }
  if (V._potCd > 0) return { ok: false, reason: 'cd' };
  const p = cs.p; if (p.hp == null || p.hp >= p.maxHp - 0.5) { toast('이미 체력이 가득해요', 'warn'); return { ok: false, reason: 'full' }; }
  const before = p.hp; p.hp = Math.min(p.maxHp, p.hp + 50); const got = Math.round(p.hp - before);
  g.potions = have - 1; V._potCd = V._potCdMax = 1.0;
  try { cs.fx && cs.fx.ring(p.x, p.z, { color: 0x6BE86A, r0: 0.3, r1: 1.8, life: 0.45, opacity: 0.92 }); cs.fx && cs.fx.burst(p.x, 1.15, p.z, { color: 0x9CF59A, count: 14, speed: 1.8, up: 2.6, size: 0.22, life: 0.55, tex: 'star_08' }); } catch (e) {}
  try { UI.floatTextWorld && UI.floatTextWorld('+' + got, p.x, 2.35, p.z, '#7CE86A', cs.cam, { big: true, dur: 0.95 }); } catch (e) {}
  try { window.CPL_POP && window.CPL_POP.show('+' + got + ' HP', '회복 물약', 'dodge', window.innerWidth * 0.5, window.innerHeight * 0.44); } catch (e) {}
  try { Sfx().rest && Sfx().rest(); } catch (e) {}
  try { Sfx().potionDrink && Sfx().potionDrink(); } catch (e) {} /* v111: 물약 회복 보글·상승음 */
  try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
  const bp = $('#v105Qpotion'); if (bp) { bp.classList.remove('pop'); void bp.offsetWidth; bp.classList.add('pop'); }
  V.refreshQuickBar(); saveSoon();
  return { ok: true, heal: got, left: g.potions };
};

V.useSnack = function(){
  const cs = combatState(); if (!cs) return { ok: false, reason: 'mode' };
  if (V._snackCd > 0) return { ok: false, reason: 'cd' };
  const g = D.game; if ((g.snacks || 0) <= 0) { toast('간식이 없어요!', 'warn'); try { Sfx().error && Sfx().error(); } catch (e) {} return { ok: false, reason: 'empty' }; }
  g.snacks -= 1; V._snackCd = V._snackCdMax = 0.8;
  const p = cs.p; let heal = 0;
  if (p.hp != null && p.hp < p.maxHp) { const b = p.hp; p.hp = Math.min(p.maxHp, p.hp + 12); heal = Math.round(p.hp - b); }
  try { UI.emoteAt && UI.emoteAt('heart', p.x, 1.95, p.z, cs.cam, 1.3); } catch (e) {}
  try { if (cs.fx) cs.fx.burst(p.x, 1.3, p.z, { color: 0xFFB6C8, count: 10, speed: 1.6, up: 2.0, size: 0.2, life: 0.5, tex: 'star_08' }); } catch (e) {}
  if (heal) { try { UI.floatTextWorld && UI.floatTextWorld('+' + heal, p.x, 2.25, p.z, '#7CE86A', cs.cam, { dur: 0.8 }); } catch (e) {} }
  toast(heal ? ('펫 간식 냠냠! HP +' + heal) : '펫 간식 냠냠! 기분 좋아졌어요', 'good');
  try { Sfx().capturePop && Sfx().capturePop(); } catch (e) {}
  try { UI.updateHeroStatus && UI.updateHeroStatus(); UI.refreshHud && UI.refreshHud(); } catch (e) {}
  const bs = $('#v105Qsnack'); if (bs) { bs.classList.remove('pop'); void bs.offsetWidth; bs.classList.add('pop'); }
  V.refreshQuickBar(); saveSoon();
  return { ok: true, heal };
};

V.useCharm = function(){
  const cs = combatState(); if (!cs) return { ok: false, reason: 'mode' };
  if (V.charmT > 0) { toast('수호 부적이 이미 빛나고 있어요 (' + Math.ceil(V.charmT) + '초)', 'warn'); return { ok: false, reason: 'active' }; }
  if (V.charms() <= 0) { toast('수호 부적이 없어요 — 희귀 드롭으로 얻을 수 있어요', 'warn'); return { ok: false, reason: 'empty' }; }
  D.game.charms = V.charms() - 1; V.charmT = 15;
  toast('수호 부적! 15초 동안 받는 피해 -50%', 'good');
  try { Sfx().uiConfirm && Sfx().uiConfirm(); Sfx().spell && Sfx().spell(); } catch (e) {}
  try { Sfx().charmBuff && Sfx().charmBuff(); } catch (e) {} /* v111: 부적 보호막 공명 스웰 */
  try { cs.fx && cs.fx.ring(cs.p.x, cs.p.z, { color: 0xFFE066, r0: 0.4, r1: 2.2, life: 0.5, opacity: 0.95 }); } catch (e) {}
  const bc = $('#v105Qcharm'); if (bc) { bc.classList.remove('pop'); void bc.offsetWidth; bc.classList.add('pop'); }
  V.refreshQuickBar(); saveSoon();
  return { ok: true, t: 15 };
};

/* v142: 마력 물약(파란 물약) — MP 를 즉시 회복 */
V.useMpPotion = function(){
  const cs = combatState(); if (!cs) return { ok: false, reason: 'mode' };
  const have = V.mpPotions();
  if (have <= 0) { toast('마력 물약이 없어요 — 몬스터·바위를 쓰러뜨려 드롭을 주워 보세요!', 'warn'); try { Sfx().error && Sfx().error(); } catch (e) {} return { ok: false, reason: 'empty' }; }
  if (V._mpCd > 0) return { ok: false, reason: 'cd' };
  const p = cs.p; const before = V.mp(), max = V.maxMp();
  if (before >= max - 0.5) { toast('이미 마력이 가득해요', 'warn'); return { ok: false, reason: 'full' }; }
  V.setMp(before + V.MP_POTION_HEAL); const got = Math.round(V.mp() - before);
  V.setMpPotions(have - 1); V._mpCd = V._mpCdMax = 0.6;
  try { cs.fx && cs.fx.ring(p.x, p.z, { color: 0x4FC3FF, r0: 0.3, r1: 1.8, life: 0.45, opacity: 0.92 }); cs.fx && cs.fx.burst(p.x, 1.15, p.z, { color: 0x9BE3FF, count: 14, speed: 1.8, up: 2.6, size: 0.22, life: 0.55, tex: 'star_08' }); } catch (e) {}
  try { UI.floatTextWorld && UI.floatTextWorld('+' + got + ' MP', p.x, 2.35, p.z, '#7FD8FF', cs.cam, { dur: 0.9 }); } catch (e) {}
  try { window.CPL_POP && window.CPL_POP.show('+' + got + ' MP', '마력 물약', 'combo', window.innerWidth * 0.5, window.innerHeight * 0.44); } catch (e) {}
  try { Sfx().potionDrink && Sfx().potionDrink(); } catch (e) {}
  try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
  const bm = $('#v105Qmp'); if (bm) { bm.classList.remove('pop'); void bm.offsetWidth; bm.classList.add('pop'); }
  V.refreshQuickBar(); saveSoon();
  return { ok: true, heal: got, mp: Math.round(V.mp()), left: V.mpPotions() };
};

/* 수호 부적 — 받는 피해 -50% */
try {
  const _hdt = W.heroDamageTaken;
  if (_hdt) W.heroDamageTaken = function(player, raw, boss){ const d = _hdt.apply(this, arguments); return (V.charmT > 0 && d > 0) ? Math.max(1, Math.round(d * 0.5)) : d; };
} catch (e) {}

/* ================================================================ 2) 액티브 스킬 자유 교체 */
const SKILL_EXTRA = {
  knight:     [{ id: 'dash', ko: '질풍 돌진', desc: '전방으로 돌진해 지나가는 적을 넓게 베어 넘깁니다.' }, { id: 'nova', ko: '수호의 함성', desc: '주변 360° 적을 밀쳐내는 강한 충격파를 퍼뜨립니다.' }],
  barbarian:  [{ id: 'nova', ko: '대지 강타', desc: '도약 후 내리쳐 주변 360° 적을 한 번에 날려버립니다.' }, { id: 'dash', ko: '광폭 돌진', desc: '앞으로 내달리며 지나가는 길의 모든 적을 밀어냅니다.' }],
  rogue:      [{ id: 'dash', ko: '그림자 연격', desc: '그림자처럼 파고들어 지나가는 적을 빠르게 베어 넘깁니다.' }, { id: 'nova', ko: '칼날 폭풍', desc: '주변 360°에 칼날을 휘둘러 적을 모두 베어냅니다.' }],
  ranger:     [{ id: 'volley', ko: '화살 폭풍', desc: '전방 먼 곳까지 화살을 쏟아내 3연속으로 꿰뚫습니다.' }, { id: 'heal', ko: '바람의 가호', desc: '체력을 20% 회복하고 주변 적을 바람으로 밀쳐냅니다.' }],
  mage:       [{ id: 'volley', ko: '불꽃 세례', desc: '전방 먼 곳까지 3연속 폭발을 일으켜 적을 휩쓸어요.' }, { id: 'nova', ko: '마력 폭발', desc: '주변 360°에 마력을 폭발시켜 적을 밀쳐냅니다.' }],
  paladin:    [{ id: 'dash', ko: '성스러운 돌진', desc: '성광과 함께 돌진해 지나가는 적을 정화합니다.' }, { id: 'nova', ko: '심판의 빛', desc: '주변 360°에 심판의 빛을 터뜨려 적을 물리칩니다.' }],
  ninja:      [{ id: 'dash', ko: '순간 참격', desc: '잔상을 남기며 돌진해 지나가는 적을 베어 넘깁니다.' }, { id: 'nova', ko: '수리검 폭풍', desc: '주변 360°로 수리검을 뿌려 적을 한 번에 베어냅니다.' }],
  witch:      [{ id: 'volley', ko: '별빛 세례', desc: '전방 먼 곳까지 별빛이 쏟아져 3연속 폭발합니다.' }, { id: 'nova', ko: '저주 폭발', desc: '주변 360°에 저주의 충격파를 터뜨립니다.' }],
  blackknight:[{ id: 'dash', ko: '심연 돌격', desc: '어둠을 두르고 돌진해 지나가는 적을 짓밟습니다.' }, { id: 'nova', ko: '공포의 파동', desc: '주변 360°에 공포의 충격파를 퍼뜨립니다.' }],
  vampire:    [{ id: 'dash', ko: '박쥐 돌진', desc: '박쥐 떼로 흩어져 돌진하며 지나가는 적의 기력을 빼앗습니다.' }, { id: 'nova', ko: '피의 폭발', desc: '주변 360°에 붉은 충격파를 터뜨립니다.' }],
  druid:      [{ id: 'volley', ko: '가시 세례', desc: '전방 먼 곳까지 가시가 솟아나 3연속으로 적을 꿰뚫습니다.' }, { id: 'heal', ko: '자연의 치유', desc: '체력을 20% 회복하고 주변 적을 가시로 밀쳐냅니다.' }],
  cleric:     [{ id: 'volley', ko: '축복의 빛', desc: '전방 먼 곳까지 빛이 쏟아져 3연속 폭발합니다.' }, { id: 'heal', ko: '치유의 기도', desc: '체력을 20% 회복하고 주변 적을 빛으로 정화합니다.' }]
};
const KIND_ICON = { dash: 'assets/icons/chibi/128/armored_boots.png', nova: 'assets/icons/chibi/128/crystal_orb.png', volley: 'assets/icons/chibi/128/quiver_of_arrows.png', heal: 'assets/icons/chibi/128/potion.png' };
V.poolFor = function(cls){
  const cd = (D.HERO_CLASSES && D.HERO_CLASSES[cls]) || D.HERO_CLASSES.knight;
  const art = (D.COMBAT_ART && D.COMBAT_ART[cls]) || {};
  /* v134(#62395): 고유 스킬 아이콘 = 직업 스킬명·동작에서 유추 가능한 치비 아이콘 1:1 (D.SKILL_ICON, 칼 금지) */
  const _sigIcon = (D.SKILL_ICON && D.SKILL_ICON[cls]) ? ('assets/icons/chibi/128/' + D.SKILL_ICON[cls] + '.png?v=166') : (art.skill || KIND_ICON.nova);
  const list = [{ id: 'sig', kind: 'sig', ko: cd.skill, desc: cd.skillDesc || '클래스 고유 스킬', icon: _sigIcon, cd: 6.0 }];
  (SKILL_EXTRA[cls] || SKILL_EXTRA.knight).forEach(s => list.push({ id: s.id, kind: s.id, ko: s.ko, desc: s.desc, icon: KIND_ICON[s.id] || KIND_ICON.nova, cd: 6.0 }));
  return list;
};
V.equipped = function(cls){
  const pool = V.poolFor(cls); const id = (D.game && D.game.hero && D.game.hero.skillId) || 'sig';
  return pool.find(s => s.id === id) || pool[0];
};
V.equipSkill = function(id){
  const cls = (D.game.hero && D.game.hero.cls) || 'knight';
  const sk = V.poolFor(cls).find(s => s.id === id); if (!sk) return false;
  D.game.hero.skillId = id; try { D.save && D.save(); } catch (e) {}
  try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
  try { const btn = $('#btnSkill'); if (btn) { btn.setAttribute('aria-label', sk.ko + ' · 길게 눌러 스킬 교체'); btn.title = sk.ko; } } catch (e) {}
  toast('액티브 스킬 장착 · ' + sk.ko, 'good');
  try { Sfx().uiConfirm && Sfx().uiConfirm(); } catch (e) {}
  try { renderSkillSheet(); } catch (e) {}
  return true;
};
/* W.heroGear — 장착 스킬 이름/설명을 실시간 반영 (HUD·플로팅·던전 라벨) */
try {
  const _hg = W.heroGear;
  if (_hg) W.heroGear = function(){
    const g = _hg.apply(this, arguments);
    try { if (g && g.cls) { const sk = V.equipped(g.cls); if (sk) { g.skill = sk.ko; g.skillDesc = sk.desc; g.skillCd = sk.cd; g.skillId = sk.id; g.skillKind = sk.kind; } } } catch (e) {}
    return g;
  };
} catch (e) {}
function clsColor(cls){ try { const c = (D.HERO_CLASSES[cls] || {}).color || '#bfe0ff'; return parseInt(String(c).replace('#', ''), 16) || 0xbfe0ff; } catch (e) { return 0xbfe0ff; } }
function castPoolSkill(Fd, h, g, sk){
  if ((Fd.skillCd || 0) > 0) return { ok: false, reason: 'cd', cd: +Fd.skillCd.toFixed(2) };
  if (h._atkT > 0) return { ok: false, reason: 'attack_busy' };
  const p = Fd.player, fx = Fd.fx, cls = g.cls, col = clsColor(cls);
  Fd.skillCd = 6.0; Fd.skillName = sk.ko; Fd.skillShotT = 0.35;
  try { W.faceNearestEnemy && W.faceNearestEnemy(5.5); } catch (e) {}
  try { const action = h.attack && h.attack({ dur: 0.62, skill: true }); h._atkT = (action && (action.duration || action.release)) || 0.55; } catch (e) { h._atkT = 0.5; }
  /* v142: 스킬 스윙 소리 — 무기 키 전달 */
  try { Sfx().whoosh && Sfx().whoosh(2, W.audioWeaponKey ? W.audioWeaponKey(h) : ''); } catch (e) {}
  const fwdx = Math.sin(p.facing), fwdz = Math.cos(p.facing);
  const scope = { g, skill: true, seen: new Set(), dmg: Math.round(g.atk * 3.1) };
  let hits = 0;
  const impact = (shape) => { try { const r = W.resolveStarterImpact && W.resolveStarterImpact(scope, shape); if (r && r.count) hits += r.count; } catch (e) {} };
  const pal = (D.Sakuga && D.Sakuga.palForClass && D.Sakuga.palForClass(cls)) || 'azure_steel';
  if (sk.kind === 'nova') {
    impact({ kind: 'area', x: p.x, z: p.z, range: 4.4 });
    if (fx) { fx.ring(p.x, p.z, { color: col, r0: 0.5, r1: 4.6, life: 0.5, opacity: 0.95 }); fx.ring(p.x, p.z, { color: 0xffffff, r0: 0.3, r1: 3.0, life: 0.36, opacity: 0.7 }); fx.burst(p.x, 1.0, p.z, { color: col, count: 26, speed: 4.2, up: 2.2, size: 0.34, life: 0.55, tex: 'star_01' }); }
    try { D.Sakuga && Fd.scene && D.Sakuga.play(Fd.scene, 'ground_slam', { x: p.x, y: 1.0, z: p.z, pal, size: 5.4 }); } catch (e) {}
    Fd.hitstop = Math.max(Fd.hitstop || 0, 0.06); Fd.heroSquash = 0.6; Fd.heroSquashDir = -1;
  } else if (sk.kind === 'dash') {
    const dist = 4.2, nx = p.x + fwdx * dist, nz = p.z + fwdz * dist;
    impact({ kind: 'area', x: p.x, z: p.z, range: 2.6 });
    p.vx += fwdx * 16; p.vz += fwdz * 16; Fd.dodgeT = 0.22; Fd.dodgeVX = fwdx * 16; Fd.dodgeVZ = fwdz * 16;
    impact({ kind: 'area', x: nx, z: nz, range: 3.4 });
    if (fx) { fx.ring(p.x + fwdx * 1.5, p.z + fwdz * 1.5, { color: col, r0: 0.4, r1: 3.6, life: 0.4 }); fx.burst(nx, 1.0, nz, { color: col, count: 22, speed: 3.4, up: 2.0, size: 0.3, life: 0.5, tex: 'star_08' }); }
    try { D.Sakuga && Fd.scene && (D.Sakuga.play(Fd.scene, 'dash_burst', { x: p.x, y: 0.4, z: p.z, pal: 'stone_dust', size: 2.6, flip: fwdx < -0.08 }), D.Sakuga.play(Fd.scene, 'slash_cross', { x: nx, y: 1.2, z: nz, pal, size: 4.2, flip: fwdx < -0.08 })); } catch (e) {}
    Fd.hitstop = Math.max(Fd.hitstop || 0, 0.05);
  } else if (sk.kind === 'volley') {
    [2.4, 4.6, 6.8].forEach((d) => {
      const tx = p.x + fwdx * d, tz = p.z + fwdz * d;
      impact({ kind: 'area', x: tx, z: tz, range: 2.6 });
      if (fx) { fx.ring(tx, tz, { color: col, r0: 0.3, r1: 2.6, life: 0.42 }); fx.burst(tx, 1.1, tz, { color: col, count: 14, speed: 2.8, up: 2.4, size: 0.3, life: 0.5, tex: 'star_06' }); }
      try { D.Sakuga && Fd.scene && D.Sakuga.play(Fd.scene, cls === 'ranger' ? 'thrust_pierce' : 'slash_rising', { x: tx, y: 1.2, z: tz, pal, size: 3.0 }); } catch (e) {}
    });
  } else if (sk.kind === 'heal') {
    const heal = Math.ceil((p.maxHp || 100) * 0.2); p.hp = Math.min(p.maxHp, p.hp + heal);
    impact({ kind: 'area', x: p.x, z: p.z, range: 3.6 });
    if (fx) { fx.ring(p.x, p.z, { color: 0x8CE690, r0: 0.4, r1: 3.4, life: 0.5 }); fx.burst(p.x, 1.2, p.z, { color: 0xA8F2A0, count: 20, speed: 2.2, up: 2.8, size: 0.3, life: 0.7, tex: 'star_08' }); }
    try { UI.floatTextWorld && UI.floatTextWorld('+' + heal, p.x, 2.4, p.z, '#7CE86A', Fd.cam, { big: true, dur: 0.9 }); } catch (e) {}
    try { Sfx().rest && Sfx().rest(); } catch (e) {}
  }
  Fd.kick = 0.45; Fd.flashI = Math.max(Fd.flashI || 0, 0.28);
  /* v142: 적중한 스킬은 히트스톱·스케일 펀치·타격음(hit)까지 한 벌로 */
  if (hits > 0) {
    Fd.hitstop = Math.max(Fd.hitstop || 0, 0.05);
    try { h._hitPunch = Math.max(h._hitPunch || 0, 0.16); h._hitPunchT = 0.12; } catch (e) {}
    try { Sfx().hit && Sfx().hit(true, 2, 'flesh', 3, W.audioWeaponKey ? W.audioWeaponKey(h) : ''); } catch (e) {}
  }
  try { UI.floatTextWorld && UI.floatTextWorld('★ ' + sk.ko + '!', p.x, 2.2, p.z, '#ffe033', Fd.cam, { big: true, dur: 1.0 }); } catch (e) {}
  try { const xp = D.addHeroXp(6); if (xp && xp.ups > 0) toast('모험가 레벨 업! Lv.' + xp.lvl, 'good'); } catch (e) {}
  try { Sfx().ult && Sfx().ult(); Sfx().spell && Sfx().spell(); } catch (e) {}
  try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
  return { ok: true, skill: sk.ko, cls, cd: 6, kind: sk.kind, hits };
}
/* W.heroFieldSkill — 장착 스킬이 'sig'(클래스 고유)면 기존 구현, 아니면 풀 스킬 발동
   v142: 쓸 때마다 MP(SKILL_MP_COST) 소모 — 부족하면 캐스팅 없이 거부(버튼은 dim 상태로 유지) */
try {
  const _hfs = W.heroFieldSkill;
  if (_hfs) W.heroFieldSkill = function(){
    try {
      const Fd = W.field; const h = Fd && Fd.hero; if (!h || !D.app || D.app.mode !== 'field') return { ok: false };
      const g = W.heroGear(); const sk = V.equipped(g.cls);
      const cost = V.SKILL_MP_COST;
      if (V.mp() < cost) {
        try { toast('마력(MP)이 부족해요! (' + Math.round(V.mp()) + '/' + cost + ')', 'warn'); Sfx().error && Sfx().error(); UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {}
        return { ok: false, reason: 'mp', cost: cost, mp: Math.round(V.mp()) };
      }
      let r;
      if (!sk || sk.kind === 'sig') r = _hfs.apply(this, arguments);
      else r = castPoolSkill(Fd, h, g, sk);
      if (r && r.ok) { V.setMp(V.mp() - cost); try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {} }
      return r;
    } catch (e) { console.warn('[v105 skill]', e); return { ok: false }; }
  };
} catch (e) {}

/* 스킬 교체 시트 */
function renderSkillSheet(){
  const el = document.getElementById('v105SkillSheet'); if (!el) return;
  const cls = (D.game.hero && D.game.hero.cls) || 'knight'; const cd = D.HERO_CLASSES[cls] || {}; const cur = V.equipped(cls);
  el.innerHTML = '<div class="v105-ss-card"><div class="v105-ss-head"><b>' + esc(cd.ko || '모험가') + ' 액티브 스킬 교체</b><button type="button" data-ss-close aria-label="닫기">✕</button></div>' +
    '<p class="v105-ss-sub">직업 스킬 3종 중 원하는 액티브 기술 1개를 골라 전투 스킬 버튼에 장착하세요. (쿨타임 6초)</p>' +
    V.poolFor(cls).map(s => '<button type="button" class="v105-ss-item' + (s.id === cur.id ? ' on' : '') + '" data-ss-id="' + s.id + '">' +
      '<span class="v105-ss-ico"><img src="' + s.icon + '" alt="" draggable="false"></span>' +
      '<span class="v105-ss-info"><b>' + esc(s.ko) + '</b><small>' + esc(s.desc) + '</small></span>' +
      '<span class="v105-ss-tag">' + (s.id === cur.id ? '장착 중' : '장착') + '</span></button>').join('') +
    '</div>';
}
function openSkillSheet(){
  let el = document.getElementById('v105SkillSheet');
  if (!el) {
    el = document.createElement('div'); el.id = 'v105SkillSheet'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el);
    el.addEventListener('pointerdown', (e) => {
      if (e.target === el || e.target.closest('[data-ss-close]')) { e.preventDefault(); closeSkillSheet(); return; }
      const b = e.target.closest('[data-ss-id]'); if (b) { e.preventDefault(); e.stopPropagation(); V.equipSkill(b.getAttribute('data-ss-id')); }
    });
  }
  renderSkillSheet(); el.classList.add('open'); el.setAttribute('aria-hidden', 'false');
}
function closeSkillSheet(){ const el = document.getElementById('v105SkillSheet'); if (el) { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); } }
V.openSkillSheet = openSkillSheet; V.closeSkillSheet = closeSkillSheet;

/* 레이디얼(스킬 버튼 길게 누르기)에 '스킬 교체' 3번째 항목 주입 */
(function patchRadial(){
  const wrap = () => document.getElementById('v101Radial');
  function inject(){
    const w = wrap(); if (!w || !w.classList.contains('on') || w.querySelector('#v105RadialSwap')) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'v105RadialSwap'; b.className = 'v101-rad-item swap';
    b.innerHTML = '<i class="v101-rad-ico"><span class="ico">' + ((UI.ICON && (UI.ICON.swap || UI.ICON.spark)) || '') + '</span></i><b>스킬 교체</b><small>' + esc((V.equipped(((D.game.hero || {}).cls) || 'knight') || {}).ko || '액티브 3종') + '</small>';
    w.appendChild(b);
    const items = Array.from(w.querySelectorAll('.v101-rad-item'));
    const angs = items.length === 3 ? [-148, -90, -32] : [-125, -55];
    items.forEach((it, i) => it.style.setProperty('--ang', (angs[i] != null ? angs[i] : -90) + 'deg'));
    b.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      try { w.classList.remove('on', 'fan'); w.setAttribute('aria-hidden', 'true'); } catch (er) {}
      openSkillSheet();
    });
  }
  try {
    const obs = new MutationObserver(() => { try { inject(); } catch (e) {} });
    let attached = null;
    /* #v101Radial 은 스킬 버튼을 길게 누를 때 처음 생성된다 — 0.3초마다 새로 생겼는지만 가볍게 확인 */
    setInterval(() => {
      const w = document.getElementById('v101Radial');
      if (w && w !== attached) { attached = w; try { obs.observe(w, { attributes: true, attributeFilter: ['class'] }); inject(); } catch (e) {} }
    }, 300);
  } catch (e) {}
})();

/* ================================================================ 3) RPG 정석 드랍 */
const LOOT_DEF = {
  coin:      { icon: 'assets/icons/chibi/128/coin.png',                          rarity: 'common', col: 0xFFD23A, popCol: '#FFD43B', nm: '' },
  treat:     { icon: 'assets/icons/chibi/128/evo_candy.png',          rarity: 'rare',   col: 0x6FD3FF, popCol: '#8FE6FF', nm: '사탕' },
  potion:    { icon: 'assets/icons/chibi/128/potion.png',           rarity: 'rare',   col: 0x59E08A, popCol: '#7CE86A', nm: '물약' },
  scroll:    { icon: 'assets/icons/chibi/128/upgrade_stone.png?v=166',      rarity: 'rare',   col: 0x8FD3FF, popCol: '#A8DEFF', nm: '주문서' },
  charm:     { icon: 'assets/icons/chibi/128/amulet.png',            rarity: 'epic',   col: 0xC08CFF, popCol: '#D6B0FF', nm: '부적' },
  goldcandy: { icon: 'assets/icons/chibi/128/gold_candy.png?v=166',     rarity: 'legend', col: 0xFFC83D, popCol: '#FFD43B', nm: '황금 사탕' },
  dinoegg:   { icon: 'assets/icons/chibi/128/egg.png',            rarity: 'legend', col: 0xFFC83D, popCol: '#FFD43B', nm: '공룡 알' }, /* v110: 설원 수호자 전설 황금 빛기둥 드랍 */
  gear:      { icon: 'assets/icons/chibi/128/longsword.png',              rarity: 'legend', col: 0xFFC83D, popCol: '#FFE27A', nm: '장비' }
};
const RARITY = {
  common: { beam: 0,    glow: 0.85, shadow: 0.26 },
  rare:   { beam: 1.0,  glow: 1.10, shadow: 0.26 },
  epic:   { beam: 3.4,  glow: 1.55, shadow: 0.28 },
  legend: { beam: 7.0,  glow: 2.0,  shadow: 0.30 }
};
const TEX = {};
function iconTex(kind){
  if (TEX[kind]) return TEX[kind];
  try { if (!THREE || !THREE.TextureLoader) return null; const t = new THREE.TextureLoader().load(LOOT_DEF[kind].icon); try { t.encoding = THREE.sRGBEncoding; } catch (e) {} TEX[kind] = t; return t; } catch (e) { return null; }
}
let _glowT = null;
function glowTex(){
  if (_glowT) return _glowT;
  try {
    if (!THREE) return null;
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.32, 'rgba(255,255,255,.62)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    _glowT = new THREE.CanvasTexture(c); return _glowT;
  } catch (e) { return null; }
}

const LOOT = { scene: null, holder: null, mode: null, root: null, items: [], spent: 0 };
V._loot = LOOT;
function ensureLootRoot(mode){
  const holder = mode === 'dungeon' ? W.dungeon : W.field;
  if (!holder || !holder.scene || !THREE) return null;
  if (LOOT.root && LOOT.scene === holder.scene && LOOT.root.parent === holder.scene) return LOOT.root;
  /* 씬이 바뀌면 기존 아이템/루트 정리 */
  if (LOOT.root && LOOT.root.parent) { try { LOOT.root.parent.remove(LOOT.root); } catch (e) {} }
  LOOT.items.length = 0; LOOT.root = null;
  LOOT.scene = holder.scene; LOOT.holder = holder; LOOT.mode = mode;
  const root = new THREE.Group(); root.name = 'v105Loot'; root.renderOrder = 4;
  holder.scene.add(root); LOOT.root = root;
  return root;
}

/* v167: 던전 드랍 3D 로우폴리 — 2D 스프라이트(글로우 · 아이콘) 대신 각진 3D 메시(NormalBlending · 소형 · 저투명).
   ?v=166 던전 스샷 검수에서 몹 처치 드랍이 던전 씬에 Sprite 를 만들던 잔여분을 3D 로 교체(필드 드랍은 기존 유지). */
function dropGlow3D(col, coin){
  const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: (coin ? 0.34 : 0.55) * 0.5, depthWrite: false, blending: THREE.NormalBlending, toneMapped: false });
  return new THREE.Mesh(new THREE.OctahedronGeometry(1, 0), mat);
}
function dropMesh3D(kind, col){
  let geo;
  if (kind === 'coin') geo = new THREE.CylinderGeometry(0.40, 0.40, 0.11, 10);
  else if (kind === 'goldcandy') geo = new THREE.OctahedronGeometry(0.38, 0);
  else if (kind === 'treat') geo = new THREE.OctahedronGeometry(0.34, 0);
  else if (kind === 'potion') geo = new THREE.SphereGeometry(0.30, 8, 6);
  else if (kind === 'scroll') geo = new THREE.BoxGeometry(0.42, 0.54, 0.09);
  else if (kind === 'charm') geo = new THREE.ConeGeometry(0.30, 0.52, 6);
  else if (kind === 'dinoegg') geo = new THREE.SphereGeometry(0.29, 8, 6);
  else if (kind === 'gear') geo = new THREE.BoxGeometry(0.14, 0.62, 0.14);
  else geo = new THREE.OctahedronGeometry(0.30, 0);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1, toneMapped: false }));
  if (kind === 'coin') m.rotation.x = Math.PI / 2;   /* 동전 앞면이 카메라를 향하도록 */
  return m;
}
function makeDrop(d, x, z, i, n, opt){
  const def = LOOT_DEF[d.kind] || LOOT_DEF.coin; const rar = RARITY[d.rarity || def.rarity] || RARITY.common;
  const col = d.col != null ? d.col : def.col;
  const bigBeam = d.kind === 'dinoegg'; /* v110: 공룡 알 전설 황금 빛기둥 — 흰 설원에서도 또렷한 NormalBlending 굵은 기둥 */
  const dg3d = LOOT.mode === 'dungeon'; /* v167: 던전 드랍 = 3D 메시(2D Sprite 0) */
  const grp = new THREE.Group(); grp.position.set(x, 0, z);
  const shMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: rar.shadow, depthWrite: false });
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.2, 14), shMat); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; sh.renderOrder = 3; grp.add(sh);
  let glow = null; const gt = glowTex();
  if (dg3d) { glow = dropGlow3D(col, d.kind === 'coin'); glow.scale.setScalar(rar.glow * (d.kind === 'coin' ? 0.62 : 1.0) * 0.22); glow.position.y = 0.18; glow.renderOrder = 4; grp.add(glow); }
  else if (gt) { glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: col, transparent: true, opacity: d.kind === 'coin' ? 0.34 : 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(rar.glow * (d.kind === 'coin' ? 0.62 : 1.0)); glow.position.y = 0.18; glow.renderOrder = 4; grp.add(glow); }
  let spr = null; const it = dg3d ? null : iconTex(d.kind);
  if (dg3d) { spr = dropMesh3D(d.kind, d.kind === 'coin' ? 0xFFD23A : col); spr.position.y = bigBeam ? 0.62 : 0.48; spr.renderOrder = 5; grp.add(spr); }
  else if (it) { spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: it, color: 0xffffff, transparent: true, depthWrite: false })); spr.scale.setScalar(d.kind === 'coin' ? 0.42 : (bigBeam ? 0.82 : 0.52)); spr.position.y = bigBeam ? 0.62 : 0.5; spr.renderOrder = 5; grp.add(spr); }
  else { const m = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshBasicMaterial({ color: col })); m.position.y = 0.4; grp.add(m); spr = m; }
  /* 등급별 빛기둥 — 일반 0 · 희귀 파랑 글린트(1m) · 영웅 보라 빔(3.4m) · 전설 황금 기둥(7m) */
  let beam = null, beamIn = null;
  if (rar.beam > 0) {
    const bm = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, depthWrite: false, blending: bigBeam ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
    beam = new THREE.Mesh(new THREE.CylinderGeometry(bigBeam ? 0.22 : 0.11, bigBeam ? 0.40 : 0.2, rar.beam, bigBeam ? 14 : 10, 1, true), bm); beam.position.y = rar.beam / 2; beam.renderOrder = 4; grp.add(beam);
    const im = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    beamIn = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, rar.beam * 0.92, 8, 1, true), im); beamIn.position.y = rar.beam / 2; beamIn.renderOrder = 4; grp.add(beamIn);
  }
  const a = (i / Math.max(1, n)) * Math.PI * 2 + Math.random() * 0.5;
  const sp = 1.5 + Math.random() * 0.9;
  const item = {
    grp, sh, shMat, glow, spr, beam, beamIn, kind: d.kind, d, def, rar, col, beamK: bigBeam ? 0.66 : 0.34, glowK: dg3d ? 0.5 : 1,
    x, z, y: 0.05, vx: Math.cos(a) * sp, vz: Math.sin(a) * sp, vy: 3.0 + Math.random() * 0.6,
    bounces: 0, state: 'fly', t: 0, spd: 0, life: 9, ph: Math.random() * 6.28, fade: 1
  };
  return item;
}

function grant(d){
  const g = D.game; const n = d.n || 1; const k = d.kind;
  if (k === 'coin') { g.coins = (g.coins || 0) + n; try { D.trackDaily && D.trackDaily('coinsEarned', n); } catch (e) {} }
  else if (k === 'treat') { g.treats = (g.treats || 0) + n; }
  else if (k === 'potion') { g.potions = V.potions() + n; }
  else if (k === 'charm') { g.charms = V.charms() + n; }
  else if (k === 'scroll') { try { const xp = D.addHeroXp(6 * n); if (xp && xp.ups > 0) toast('모험가 레벨 업! Lv.' + xp.lvl, 'good'); } catch (e) {} }
  else if (k === 'goldcandy') { g.evoGold = (g.evoGold || 0) + n; }
  if (typeof d.fn === 'function') { try { d.fn(n); } catch (e) {} }
  if (typeof d.on === 'function') { try { d.on(n); } catch (e) {} }
  try { UI.refreshHud && UI.refreshHud(); } catch (e) {}
  V.refreshQuickBar();
}

W.Loot = W.Loot || {};
W.Loot.defs = LOOT_DEF;
/* 드랍 목록을 실제 아이템으로 떨어뜨린다. list: [{kind, n, rarity?, label?, text?, fn?, on?}] */
W.Loot.drop = function(mode, list, x, z, opt){
  opt = opt || {};
  if (!THREE || !list || !list.length) return 0;
  const root = ensureLootRoot(mode); if (!root) return 0;
  /* 코인은 여러 닢으로 쪼개 원형으로 퍼지게 */
  const flat = [];
  list.forEach(d => {
    if (!d || !d.n) return;
    if (d.kind === 'coin' && d.n > 1) {
      const total = d.n; const k = opt.boss ? clamp(Math.round(total / 24), 3, 7) : clamp(Math.round(total / 4), 2, 4);
      let rem = total; for (let i = 0; i < k; i++) { const n2 = i === k - 1 ? rem : Math.max(1, Math.round(total / k)); rem -= n2; if (n2 > 0) flat.push({ kind: 'coin', n: n2, on: d.on, fn: d.fn }); }
    } else flat.push(d);
  });
  const n = Math.min(flat.length, 18), bossBoost = opt.boss ? 1.25 : 1; /* v110: 보스 격파 시 공룡 알까지 전부 드랍되게 14→18 */
  for (let i = 0; i < n; i++) {
    const d = flat[i];
    const item = makeDrop(d, x, z, i, n, opt);
    if (bossBoost !== 1) { item.vy *= bossBoost; item.vx *= bossBoost; item.vz *= bossBoost; }
    root.add(item.grp); LOOT.items.push(item);
  }
  /* 오래된 드랍 정리 (최대 36개) */
  while (LOOT.items.length > 36) { const old = LOOT.items.shift(); try { root.remove(old.grp); disposeItem(old); } catch (e) {} }
  return n;
};
/* 지연 없이 바로 지급 (구버전 폴백/보상용) */
W.Loot.grantDirect = function(list){
  let coin = 0;
  (list || []).forEach(d => { if (d && d.n) { grant(d); if (d.kind === 'coin') coin += d.n; } });
  if (coin) { try { D.trackDaily && D.trackDaily('coinsEarned', coin); } catch (e) {} }
  saveSoon();
  return coin;
};

function disposeItem(it){
  try { it.grp.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map && false) {} o.material.dispose(); } }); } catch (e) {}
}
function canHome(it){
  if (V._holdHome) return false;
  const cs = combatState(); if (!cs) return false;
  const p = cs.p;
  /* 풀피일 때는 못 담는 회복 물약은 끌려오지 않는다 */
  if (it.kind === 'potion' && p.hp != null && p.hp >= p.maxHp - 0.5) return false;
  return true;
}
function collectItem(it, cs){
  grant(it.d);
  /* 반음씩 상승하는 획득음 */
  try {
    const now = performance.now(); if (now - (V._lastPick || 0) > 1100) V._pitch = -1; V._lastPick = now;
    V._pitch = ((V._pitch == null ? -1 : V._pitch) + 1) % 9;
    const S = Sfx(); if (S.combo) S.combo(V._pitch); else if (S.coin && it.kind === 'coin') S.coin();
  } catch (e) {}
  lootPop(it.d);
  try { if (cs.fx) cs.fx.burst(cs.p.x, 1.05, cs.p.z, { color: it.col, count: 3, speed: 1.4, up: 1.2, size: 0.16, life: 0.24 }); } catch (e) {}
  saveSoon();
}

/* 합산 팝 — 같은 종류가 0.5초 안에 연속으로 들어오면 1개 팝으로 합쳐 '15' 로 커진다 */
V._pops = {};
function ensurePopLayer(){ let l = document.getElementById('v105LootPopLayer'); if (!l) { l = document.createElement('div'); l.id = 'v105LootPopLayer'; l.setAttribute('aria-hidden', 'true'); document.body.appendChild(l); } return l; }
function popText(d, val){
  const n = val != null ? val : (d.n || 1);
  if (d.text) return d.text;
  if (d.kind === 'coin') return '+' + n;
  const nm = d.nm || (LOOT_DEF[d.kind] || {}).nm || '아이템';
  return nm + ' +' + n;
}
function lootPop(d){
  try {
    const layer = ensurePopLayer(); const now = performance.now();
    let p = V._pops[d.kind];
    if (p && p.el && p.el.isConnected && now - p.lastAt < 520) {
      p.val += (d.n || 1); p.lastAt = now; p.ttl = now + 720; p.bump = 0.07;
      p.el.querySelector('b').textContent = popText(d, p.val);
      if (d.text) p.el.querySelector('b').textContent = d.text;
      p.el.classList.remove('bump'); void p.el.offsetWidth; p.el.classList.add('bump');
    } else {
      if (p && p.el) { try { p.el.remove(); } catch (e) {} }
      const def = LOOT_DEF[d.kind] || LOOT_DEF.coin;
      const el = document.createElement('div'); el.className = 'v105-lootpop'; el.style.setProperty('--lc', d.popCol || def.popCol || '#FFD43B');
      el.innerHTML = '<b></b>';
      el.querySelector('b').textContent = popText(d);
      layer.appendChild(el);
      p = V._pops[d.kind] = { el, val: d.n || 1, lastAt: now, ttl: now + 720, bump: 0.07 };
    }
  } catch (e) {}
}

function updateLoot(dt){
  const cs = combatState(); if (!cs) return;
  if (!LOOT.root || LOOT.holder !== cs.holder || LOOT.scene !== cs.holder.scene) return;
  const p = cs.p; const t = performance.now() / 1000;
  for (let i = LOOT.items.length - 1; i >= 0; i--) {
    const it = LOOT.items[i]; it.t += dt;
    if (it.state === 'fly') {
      it.vy -= 20 * dt; it.x += it.vx * dt; it.z += it.vz * dt; it.y += it.vy * dt;
      if (it.y <= 0) {
        it.y = 0;
        if (it.bounces < 2 && it.vy < -0.9) { it.vy = -it.vy * 0.42; it.vx *= 0.42; it.vz *= 0.42; it.bounces++; }
        else { it.state = 'settle'; it.t = 0; it.vx = it.vz = it.vy = 0; }
      }
    } else if (it.state === 'settle') {
      /* v110: d.hold(공룡 알 1.5s) — 전설 빛기둥을 한눈에 볼 수 있게 바닥에 머문 뒤 자석 흡입 */
      if (it.t > ((it.d && it.d.hold) || 0.14)) { if (canHome(it)) { it.state = 'home'; it.spd = 1.5; it.t = 0; } else { it.state = 'idle'; it.t = 0; it.life = 9; } }
    } else if (it.state === 'home') {
      const dx = p.x - it.x, dz = p.z - it.z; const d = Math.hypot(dx, dz) || 0.001;
      if (d < 0.72) { collectItem(it, cs); try { LOOT.root.remove(it.grp); disposeItem(it); } catch (e) {} LOOT.items.splice(i, 1); continue; }
      if (!canHome(it)) { it.state = 'idle'; it.t = 0; continue; }
      it.spd = Math.min(22, it.spd + 34 * dt);
      it.x += dx / d * Math.min(d, it.spd * dt); it.z += dz / d * Math.min(d, it.spd * dt);
      it.y += (0.42 - it.y) * Math.min(1, dt * 9);
    } else { /* idle */
      it.life -= dt;
      if (it.life <= 0) { it.fade = Math.max(0, it.fade - dt * 2.5); if (it.fade <= 0) { try { LOOT.root.remove(it.grp); disposeItem(it); } catch (e) {} LOOT.items.splice(i, 1); continue; } }
      else if (canHome(it)) { it.state = 'home'; it.spd = 1.5; }
      it.y = 0.10 + Math.sin(t * 2.6 + it.ph) * 0.045;
    }
    /* 반영 */
    it.grp.position.set(it.x, 0, it.z);
    const sy = it.state === 'fly' ? it.y : it.y;
    if (it.spr) { it.spr.position.y = (it.kind === 'dinoegg' ? 0.62 : 0.48) + sy; const sc = (it.kind === 'coin' ? 0.42 : (it.kind === 'dinoegg' ? 0.82 : 0.52)) * (1 + 0.05 * Math.sin(t * 4 + it.ph)); it.spr.scale.setScalar(sc); }
    if (it.glow) { it.glow.position.y = 0.2 + sy; }
    if (it.sh) { const k = clamp(1 - sy * 0.42, 0.4, 1); it.sh.scale.setScalar(k); it.shMat.opacity = it.rar.shadow * it.fade * (it.state === 'home' ? 1 : 1); }
    if (it.beam) {
      const on = it.state === 'settle' || it.state === 'idle' || (it.state === 'home' && it.t < 0.25);
      const a = on ? Math.min(1, it.t / (it.state === 'settle' ? 0.14 : 1)) * it.fade : Math.max(0, (it.beam.material.opacity / 0.34) - dt * 4) * it.fade;
      it.beam.material.opacity = (it.beamK || 0.34) * clamp(a, 0, 1) * (0.86 + 0.14 * Math.sin(t * 5 + it.ph));
      if (it.beamIn) it.beamIn.material.opacity = 0.5 * clamp(a, 0, 1);
    }
    if (it.state === 'idle' || it.state === 'settle') { if (it.glow) it.glow.material.opacity = (it.kind === 'coin' ? 0.34 : 0.55) * (it.glowK || 1) * it.fade; }
    if (it.fade < 1) { if (it.spr) it.spr.material.opacity = it.fade; if (it.glow) it.glow.material.opacity *= it.fade; }
  }
}

function updateLootPops(){
  const cs = combatState(); const now = performance.now();
  const layer = document.getElementById('v105LootPopLayer');
  const keys = Object.keys(V._pops);
  if (!keys.length) return;
  let idx = 0;
  for (const k of keys) {
    const p = V._pops[k]; if (!p || !p.el) continue;
    if (now > p.ttl) { try { p.el.remove(); } catch (e) {} delete V._pops[k]; continue; }
    let sx = window.innerWidth / 2, sy = window.innerHeight * 0.5;
    try {
      if (cs && cs.cam && THREE) {
        const v = V._v3 || (V._v3 = new THREE.Vector3());
        v.set(cs.p.x, 2.05, cs.p.z).project(cs.cam);
        sx = (v.x * 0.5 + 0.5) * window.innerWidth; sy = (-v.y * 0.5 + 0.5) * window.innerHeight;
      }
    } catch (e) {}
    sx = clamp(sx, 48, window.innerWidth - 48); sy = clamp(sy - 14 - idx * 26, 70, window.innerHeight * 0.62);
    if (p.bump > 0) p.bump -= 0.016;
    p.el.style.transform = 'translate(-50%,-50%) translate(' + sx.toFixed(0) + 'px,' + sy.toFixed(0) + 'px)';
    p.el.style.opacity = clamp((p.ttl - now) / 260, 0, 1).toFixed(2);
    p.el.classList.toggle('bump', p.bump > 0);
    idx++;
  }
}

/* ================================================================ 4) 채팅 3D 말풍선 + 미니 채팅 피드 */
const CHAT = { bubbles: [] };
V.chatActive = function(){ return CHAT.bubbles.length > 0; }; /* v106: 채팅 말풍선 활성 여부 — 요정 말풍선(✦ 강아지가 기다려!) 숨김 판정 */
function chatLayer(){ let l = document.getElementById('v105ChatLayer'); if (!l) { l = document.createElement('div'); l.id = 'v105ChatLayer'; l.setAttribute('aria-hidden', 'true'); document.body.appendChild(l); } return l; }
V.chatBubble = function(who, text, opt){
  opt = opt || {}; text = String(text == null ? '' : text).replace(/\s+/g, ' ').trim(); if (!text) return;
  try {
    if (D.app && D.app.mode !== 'field') return;            /* 3D 말풍선은 필드에서만 */
    if (worldBlocked()) return;                              /* v150(#44069): 모달·시트·미니게임 위로 말풍선이 뚫고 나오지 않는다 */
    const layer = chatLayer(); const id = opt.id || 'me';
    for (let i = CHAT.bubbles.length - 1; i >= 0; i--) if (CHAT.bubbles[i].id === id) { try { CHAT.bubbles[i].el.remove(); } catch (e) {} CHAT.bubbles.splice(i, 1); }
    const el = document.createElement('div'); el.className = 'v105-chatb';
    el.innerHTML = '<span class="v105-cb-name">' + esc(who || '') + '</span><span class="v105-cb-text">' + esc(text.slice(0, 120)) + '</span>';
    layer.appendChild(el);
    CHAT.bubbles.push({ id, el, x: opt.x, z: opt.z, y: opt.y || 2.3, t: 0, dur: opt.dur || 4.5, trackMe: !!opt.trackMe, peerId: opt.peerId || null });
    while (CHAT.bubbles.length > 4) { const old = CHAT.bubbles.shift(); try { old.el.remove(); } catch (e) {} }
    try { if (W.fairyHide) W.fairyHide(); } catch (e) {} /* v106: 채팅 말풍선이 뜨면 ✦ 강아지가 기다려! 즉시 숨김 */
  } catch (e) {}
};
/* v150(#44069): 모달·시트·미니게임·드로어가 열려 있으면 월드 말풍선을 그리지 않는다(JS 안전망 — CSS :has 규칙과 이중) */
function worldBlocked(){
  try {
    if (UI && UI.worldBubblesBlocked) return !!UI.worldBubblesBlocked();
    return !!document.querySelector('#arcadePlay.show, .v9-modal.open, .v9-modal[aria-hidden="false"], .sheet.open, .modal.open, #arenaUI.show, #creatorScr.open, #hudMenu.open, #chatDrawer.open');
  } catch (e) { return false; }
}
V.updateChatBubbles = function(dt){
  const list = CHAT.bubbles; if (!list.length) return;
  const Fd = W.field; const cam = Fd && Fd.cam; if (!cam) return;
  const MP = W.multiplayer; const Wd = window.innerWidth || 390, Hd = window.innerHeight || 844;
  const v = V._v3 || (V._v3 = new THREE.Vector3());
  const blocked = worldBlocked();
  const placed = []; /* v150: 프레임 내 배치된 말풍선 사각형 — AABB 로 겹침 0px²(간격 ≥ 6px) 분리 */
  const hideB = function(b){ try { b.el.style.opacity = '0'; b.el.style.visibility = 'hidden'; } catch (e) {} };
  for (let i = list.length - 1; i >= 0; i--) {
    const b = list[i]; b.t += dt;
    if (b.t >= b.dur) { try { b.el.remove(); } catch (e) {} list.splice(i, 1); continue; }
    if (blocked) { hideB(b); continue; }
    let x = b.x, z = b.z;
    if (b.trackMe && Fd && Fd.player) { x = Fd.player.x; z = Fd.player.z; }
    else if (b.peerId) {
      const pe = MP && MP.peers && MP.peers[b.peerId];
      if (!pe || pe.x == null) { hideB(b); continue; } /* 대상 이탈/제거 → 유령 말풍선 금지 */
      x = pe.x; z = pe.z;
    }
    if (x == null) { hideB(b); continue; }
    v.set(x, b.y, z).project(cam);
    const rx = (v.x * 0.5 + 0.5) * Wd, ry = (-v.y * 0.5 + 0.5) * Hd;
    /* v150: 카메라 뒤(z ≥ 1 또는 z ≤ -1) · 화면 밖(빈 공간) → 말풍선을 끄고 끌어오지 않는다 */
    if (!(v.z < 1 && v.z > -1) || !isFinite(rx) || !isFinite(ry) || rx < 2 || rx > Wd - 2 || ry < 2 || ry > Hd - 2) { hideB(b); continue; }
    let sx = clamp(rx, 86, Wd - 86), sy = clamp(ry, 74, Hd * 0.7);
    const bw = (b.el.offsetWidth || 110), bh = (b.el.offsetHeight || 40);
    const hw = bw / 2, hh = bh;
    /* v150: 말풍선끼리 겹치지 않게 위로 밀기(부족하면 아래로) — 6px 간격, 자리 없으면 숨김 */
    let ok = false;
    for (let pass = 0; pass < 6 && !ok; pass++) {
      let hit = null;
      for (let k = 0; k < placed.length; k++) {
        const o = placed[k];
        if (sx + hw > o.left - 6 && sx - hw < o.right + 6 && sy > o.top - 6 && sy - hh < o.bottom + 6) { hit = o; break; }
      }
      if (!hit) { ok = true; break; }
      sy = hit.top - 6;
      if (sy - hh < 26) sy = hit.bottom + 6 + hh;
      if (sy > Hd * 0.7 || sy - hh < 20) { ok = false; break; }
    }
    if (!ok) { hideB(b); continue; }
    placed.push({ left: sx - hw, right: sx + hw, top: sy - hh, bottom: sy });
    const pop = 1 + 0.14 * Math.sin(Math.min(1, b.t / 0.2) * Math.PI);
    const out = b.t > b.dur - 0.5 ? (b.dur - b.t) / 0.5 : 1;
    b.el.style.visibility = 'visible';
    b.el.style.transform = 'translate(-50%,-100%) translate(' + sx.toFixed(0) + 'px,' + sy.toFixed(0) + 'px) scale(' + (pop * out).toFixed(3) + ')';
    b.el.style.opacity = (Math.min(1, b.t / 0.12) * out).toFixed(2);
  }
};

function ensureFeed(){ let f = document.getElementById('v105MiniFeed'); if (!f) { f = document.createElement('div'); f.id = 'v105MiniFeed'; f.setAttribute('aria-hidden', 'true'); document.body.appendChild(f); } return f; }
/* v149 — 미니 피드(실시간 알림 토스트) 자동 배치.
   기본 위치는 좌측 버튼(#codexChip 아래 = anchor.bottom + 8px).
   상단 카드(#hudTL .v9-tl-col)가 펼쳐져 내려와 있으면 그 아래(카드 bottom + 8px)로 내려서
   '알림 …님이 공용 방에 들어왔어요!' 가 펼친 카드 5행(광장 N · M/8명 ↔ 코인·간식) 위를 덮지 않게 한다 (겹침 0px²).
   접힘(.chips-collapsed)일 때는 카드가 위에 있어 기존 위치 그대로.
   v150(#44069·v149-live-return-from-aqua.png): 아쿠아에서 광장으로 돌아오는 순간(#hudTL 이 display:none 이던 프레임)에는
   #codexChip/#chatBtn 사각형이 0×0 이라 anchor.bottom(0)+8 = 8px → 맨 위 좌측 모서리에 알림이 떠서 미니맵·칩을 덮었다.
   → 0크기 anchor 는 버리고, 보이는 HUD(#hudTL/#hudTR) 아래로 폴백. 아무것도 못 재면 숨겨 두고 다시 배치한다.
   → 그리고 #hudTL·#hudTR·#heroHud·토스트(#toastLayer .v9-toast/#fieldToast)·#fieldRaidBanner·FTUE 알약(#cplFtueBadge 등)과
     교차하면 그 아래로 내려(min-gap 8px) 접힘/펼침 × 레이드 on/off × FTUE on/off 전 조합 겹침 0px². */
V.feedPlace = function(box){
  try {
    box = box || document.getElementById('v105MiniFeed');
    if (!box || !box.children || !box.children.length) { V._feedPending = false; return null; }
    const btn = document.getElementById('chatBtn'); const cx = document.getElementById('codexChip');
    const rr = function(n){ try { return n && n.getBoundingClientRect ? n.getBoundingClientRect() : null; } catch (e) { return null; } };
    const vis = function(r){ return !!(r && r.width > 1 && r.height > 1 && isFinite(r.top) && isFinite(r.bottom)); };
    const cxr = rr(cx), btr = rr(btn);
    const anchor = vis(cxr) ? cxr : (vis(btr) ? btr : null);
    const left = 10;
    const anchorTop = function(anchor){ let top = Math.round(anchor.bottom + 8); return top; };
    let top = anchor ? anchorTop(anchor) : -1;
    const bc = document.body;
    const collapsed = !!(bc && bc.classList && bc.classList.contains('chips-collapsed'));
    const card = document.querySelector('#hudTL .v9-tl-col');
    const cr = rr(card);
    if (!collapsed && vis(cr) && cr.bottom + 8 > top) top = Math.ceil(cr.bottom) + 8;
    const tl = document.getElementById('hudTL'), tr = document.getElementById('hudTR');
    if (top < 0) {
      /* anchor 를 못 잴 때(숨김·전환 프레임)는 보이는 상단 HUD 아래로 — 0+8=8px 맨 위 좌측 금지 */
      let hb = 0;
      [tl, tr].forEach(function(n){ const r = rr(n); if (vis(r)) hb = Math.max(hb, Math.round(r.bottom)); });
      if (hb > 0) top = hb + 8;
    }
    if (top < 0) { box.style.left = '-999px'; V._feedPending = true; return null; }
    const vw = window.innerWidth || 390, hd = window.innerHeight || 844;
    const n = box.children.length || 1;
    /* 말줄임 CSS 한 줄 = 12px×1.2 + 패딩 8 = 22.4 · gap 4 · 최대 폭 58vw */
    const fw = Math.round(vw * 0.58);
    const fh = Math.round(n * 22.4 + Math.max(0, n - 1) * 4);
    const obs = [];
    [tl, tr, document.getElementById('heroHud'), document.getElementById('fieldRaidBanner'), document.getElementById('fieldToast')].forEach(function(el){
      if (!el) return;
      if (el.id === 'fieldRaidBanner' && el.classList && !el.classList.contains('on')) return;
      const r = rr(el); if (vis(r)) obs.push(r);
    });
    try {
      const toasts = document.querySelectorAll('#toastLayer .v9-toast');
      for (let i = 0; i < toasts.length; i++) { const r = rr(toasts[i]); if (vis(r) && !(toasts[i].classList && toasts[i].classList.contains('off'))) obs.push(r); }
      const ftue = document.querySelectorAll('#cplFtueBadge.on, #cplFtueToast.on, #cplFtueTip.on');
      for (let i = 0; i < ftue.length; i++) { const r = rr(ftue[i]); if (vis(r)) obs.push(r); }
    } catch (e) {}
    /* 겹치면 장애물 bottom + 8 로 내린다(최대 8회). 화면 밖으로 밀리면 이번엔 숨김 */
    for (let pass = 0; pass < 8; pass++) {
      const fb = { left: left, right: left + fw, top: top, bottom: top + fh };
      let push = 0;
      for (let i = 0; i < obs.length; i++) {
        const o = obs[i];
        if (fb.left < o.right + 8 && fb.right + 8 > o.left && fb.top < o.bottom + 8 && fb.bottom + 8 > o.top) {
          const p = Math.round(o.bottom) + 8; if (p > push) push = p;
        }
      }
      if (!push) break;
      top = push;
      if (top + fh > hd - 8) { top = -1; break; }
    }
    if (top < 0) { box.style.left = '-999px'; V._feedPending = true; return null; }
    box.style.left = left + 'px'; box.style.top = top + 'px';
    V._feedPending = false;
    return { left: left, top: top };
  } catch (e) { return null; }
};
V.chatFeed = function(who, text, me){
  try {
    /* v109: 미니게임 플레이 중(#arcadePlay.show — 매치-3·타일킹·아쿠아·서바이벌·러시)에는 상단 HUD(타이머·이동 수)와 겹치지 않도록
       떠 있는 피드를 띄우지 않고 채팅 기록에만 남긴다 (타이머·이동 수와 0px 겹침) */
    if (document.querySelector('#arcadePlay.show') || document.querySelector('.v9-modal.open, .v9-modal[aria-hidden="false"]')) { /* v114(#57835): 모달(도감 등) 열림 중에도 떠 있는 피드 숨김 — 채팅 기록에만 남긴다(공용 방 입장 알림이 도감 눈금을 가리던 문제 완치) */
      try {
        if (Array.isArray(UI._chat)) {
          UI._chat.push({ who: who || '알림', text: String(text || '').slice(0, 120), sys: !who || who === '알림' });
          if (UI._chat.length > 60) UI._chat.shift();
        }
      } catch (e2) {}
      const oldBox = document.getElementById('v105MiniFeed'); if (oldBox) { try { oldBox.innerHTML = ''; oldBox.style.left = '-999px'; } catch (e3) {} }
      return;
    }
    const box = ensureFeed();
    const row = document.createElement('div'); row.className = 'v105-feed-row' + (me ? ' me' : '');
    row.innerHTML = '<b>' + esc(who || '') + '</b><span>' + esc(String(text || '').slice(0, 60)) + '</span>';
    box.appendChild(row);
    while (box.children.length > 3) { try { box.firstElementChild.remove(); } catch (e) {} }
    V.feedPlace(box); /* v149: 펼친 상단 카드가 있으면 카드 아래로 — 카드 5행 덮음 0px² */
    setTimeout(() => { try { row.classList.add('out'); } catch (e) {} }, 4500);
    setTimeout(() => { try { row.remove(); if (!box.children.length) box.style.left = '-999px'; } catch (e) {} }, 5050);
  } catch (e) {}
};
/* v149: 카드 접기/펼치기 · 화면 회전/리사이즈로 카드 높이가 바뀌면 떠 있는 알림 토스트도 즉시 재배치 */
try {
  document.addEventListener('click', function (e) {
    try {
      const t = e.target && e.target.closest ? e.target.closest('#chipsToggle, #infoRail .v9-railbtn') : null;
      if (t) setTimeout(function () { try { V.feedPlace(); } catch (e2) {} }, 90);
    } catch (e2) {}
  }, true);
  window.addEventListener('resize', function () { try { V.feedPlace(); } catch (e2) {} });
  window.addEventListener('orientationchange', function () { setTimeout(function () { try { V.feedPlace(); } catch (e2) {} }, 160); });
  /* v150: HUD 가 늦게 보이거나(미니게임 복귀) 배너·토스트·FTUE가 바뀌면 떠 있는 알림을 0.35s 안에 재배치 */
  setInterval(function () {
    try {
      const f = document.getElementById('v105MiniFeed');
      if (!f) return;
      if (V._feedPending || (f.children && f.children.length)) V.feedPlace(f);
    } catch (e2) {}
  }, 350);
} catch (e) {}

/* 내가 보낸 채팅 — 즉시 에코 */
try {
  if (UI.arcade && UI.arcade.sendChat) {
    const _send = UI.arcade.sendChat;
    UI.arcade.sendChat = function(text){
      const r = _send.apply(this, arguments);
      try { if (r) { const nm = (D.playerName && D.playerName()) || '나'; V.chatBubble(nm, text, { id: 'me', trackMe: true }); V.chatFeed(nm, text, true); } } catch (e) {}
      return r;
    };
  }
} catch (e) {}
/* 친구 채팅 수신 — 친구 머리 위 말풍선 + 피드 */
try {
  const MP = W.multiplayer;
  if (MP && MP._onData) {
    const _od = MP._onData;
    MP._onData = function(id, d){
      const r = _od.apply(this, arguments);
      try {
        if (d && d.t === 'c') {
          const p = (MP.peers && MP.peers[id]) || {};
          const nm = p.disp || p.name || '친구';
          V.chatBubble(nm, d.text, { id: 'peer:' + id, peerId: id, x: p.x, z: p.z, y: 2.3 });
          V.chatFeed(nm, d.text, false);
        }
      } catch (e) {}
      return r;
    };
  }
} catch (e) {}

/* ---------------- 같은 Wi-Fi NAT 헤어피닝/AP 격리 해결 — 무료 공개 TURN 릴레이 + restartIce() ---------------- */
try {
  const MP = W.multiplayer;
  if (MP) {
    MP._ice = function(){
      return {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun2.l.google.com:19302' },
          { urls: 'stun:stun3.l.google.com:19302' }, { urls: 'stun:stun.twilio.com:3478' }, { urls: 'stun:freestun.net:3478' },
          /* PeerJS 공식 공개 TURN (PeerJS 클라우드 시그널링과 같은 인프라) */
          { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
          /* freestun.net 공개 TURN (UDP/TCP/TLS) */
          { urls: 'turn:freestun.net:3478', username: 'free', credential: 'free' },
          { urls: 'turn:freestun.net:3479', username: 'free', credential: 'free' },
          { urls: 'turns:freestun.net:5350', username: 'free', credential: 'free' }
        ],
        iceCandidatePoolSize: 4
      };
    };
    function watchIce(conn){
      if (!conn || conn.__v105ice) return; conn.__v105ice = true;
      let tries = 0;
      const onState = (pc) => () => {
        const st = pc.iceConnectionState; try { conn.__v105iceState = st; } catch (e) {}
        if ((st === 'failed' || st === 'disconnected') && tries < 3) {
          tries++;
          try { if (pc.restartIce) pc.restartIce(); else if (pc.createOffer) pc.createOffer({ iceRestart: true }).then(o => pc.setLocalDescription(o)).catch(() => {}); } catch (e) {}
        }
      };
      const bind = () => {
        const pc = conn.peerConnection; if (!pc || pc.__v105bound) return !!(pc && pc.__v105bound);
        pc.__v105bound = true;
        try { pc.addEventListener('iceconnectionstatechange', onState(pc)); } catch (e) {}
        try { onState(pc)(); } catch (e) {}
        return true;
      };
      if (!bind()) { let n = 0; const iv = setInterval(() => { n++; if (bind() || n > 60) clearInterval(iv); }, 500); }
    }
    if (MP._attach) {
      const _attach = MP._attach;
      MP._attach = function(conn, isHost){ const r = _attach.apply(this, arguments); try { watchIce(conn); } catch (e) {} return r; };
    }
    V.iceInfo = function(){ try { return (MP.conns || []).map(c => ({ open: !!c.open, state: c.__v105iceState || (c.peerConnection && c.peerConnection.iceConnectionState) || null })); } catch (e) { return []; } };
  }
} catch (e) {}

/* ================================================================ 5) 프레임 틱 (UI.updateEmotes 뒤에 붙는다) */
let _hudT = 0, _charmFxT = 0;
V.tick = function(dt){
  dt = Math.min(0.06, dt || 0.016);
  if (V._potCd > 0) V._potCd = Math.max(0, V._potCd - dt);
  if (V._snackCd > 0) V._snackCd = Math.max(0, V._snackCd - dt);
  if (V._mpCd > 0) V._mpCd = Math.max(0, V._mpCd - dt);
  /* v142: MP 자연 회복 — 필드·던전에서 초당 MP_REGEN */
  try { if (D.app && (D.app.mode === 'field' || D.app.mode === 'dungeon')) { const m = V.mp(); if (m < V.maxMp()) V.setMp(m + V.MP_REGEN * dt); } } catch (e) {}
  if (V.charmT > 0) {
    V.charmT = Math.max(0, V.charmT - dt);
    _charmFxT -= dt;
    if (_charmFxT <= 0) {
      _charmFxT = 0.55;
      const cs = combatState();
      if (cs && cs.fx) { try { cs.fx.ring(cs.p.x, cs.p.z, { color: 0xFFE066, r0: 0.55, r1: 1.15, life: 0.42, opacity: 0.75 }); } catch (e) {} }
    }
    if (V.charmT <= 0) toast('수호 부적 효과가 끝났어요', 'info');
  }
  updateLoot(dt);
  updateLootPops();
  try { V.updateChatBubbles(dt); } catch (e) {}
  _hudT -= dt;
  if (_hudT <= 0) { _hudT = 0.12; V.refreshQuickBar(); try { UI.updateHeroStatus && UI.updateHeroStatus(); } catch (e) {} }
};
try {
  const _ue = UI.updateEmotes;
  if (_ue) UI.updateEmotes = function(dt){
    const r = _ue.apply(this, arguments);
    try { V.tick(dt || 0.016); } catch (e) { if (!V._tickWarn) { V._tickWarn = 1; try { console.warn('[v105 tick]', e); } catch (er) {} } }
    return r;
  };
} catch (e) {}

/* ================================================================ 6) 부팅/모드 진입 훅 */
function init(){
  try { buildQuickBar(); } catch (e) {}
  try {
    const h = D.game.hero || (D.game.hero = {});
    const btn = $('#btnSkill'); if (btn) { const sk = V.equipped(h.cls || 'knight'); btn.setAttribute('aria-label', sk.ko + ' · 길게 눌러 스킬 교체'); btn.title = sk.ko; }
  } catch (e) {}
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
setTimeout(init, 1500);

/* 모드 전환 시: 퀵바/말풍선/드랍 정리 */
try {
  const _setModeLog = setInterval(() => {
    const mode = D.app && D.app.mode;
    if (V._mode !== mode) {
      const prev = V._mode; V._mode = mode;
      if (prev && prev !== mode) {
        for (const b of CHAT.bubbles) { try { b.el.remove(); } catch (e) {} } CHAT.bubbles.length = 0;
      }
      if (mode === 'field' || mode === 'dungeon') { try { V.refreshQuickBar(); } catch (e) {} }
    }
  }, 250);
  V._modeIv = _setModeLog;
} catch (e) {}

/* 상태 노출 (검증/QA) */
V.state = function(){
  const cs = combatState();
  return {
    mode: D.app && D.app.mode,
    potions: V.potions(), charms: V.charms(), snacks: V.snacks(), potCd: +V._potCd.toFixed(2), charmT: +V.charmT.toFixed(1),
    skill: (() => { try { const h = D.game.hero || {}; return V.equipped(h.cls || 'knight'); } catch (e) { return null; } })(),
    loot: LOOT.items.map(it => ({ kind: it.kind, n: it.d.n, state: it.state, x: +it.x.toFixed(2), y: +it.y.toFixed(2), z: +it.z.toFixed(2), beam: it.beam ? it.beam.material.opacity : 0, home: it.state === 'home' })),
    bubbles: CHAT.bubbles.map(b => ({ id: b.id, text: (b.el.querySelector('.v105-cb-text') || {}).textContent, t: +b.t.toFixed(2), op: b.el.style.opacity })),
    feed: Array.from(document.querySelectorAll('#v105MiniFeed .v105-feed-row')).map(e => e.textContent),
    feedPlace: (() => { const f = document.getElementById('v105MiniFeed'); return f ? { left: f.style.left, top: f.style.top } : null; })(),
    hero: cs ? { hp: Math.round(cs.p.hp), maxHp: Math.round(cs.p.maxHp), x: +cs.p.x.toFixed(2), z: +cs.p.z.toFixed(2) } : null
  };
};
try { window.FANTASY = window.FANTASY || {}; window.FANTASY.api = window.FANTASY.api || {}; window.FANTASY.api.v105 = V.state; } catch (e) {}
setTimeout(() => { try { if (window.FANTASY && window.FANTASY.api) window.FANTASY.api.v105 = V.state; } catch (e) {} }, 0);
window.addEventListener('DOMContentLoaded', () => { try { if (window.FANTASY && window.FANTASY.api) window.FANTASY.api.v105 = V.state; } catch (e) {} });

})(window.CPL);
