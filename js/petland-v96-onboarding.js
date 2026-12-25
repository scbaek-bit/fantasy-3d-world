/* 🐾 큐브 펫 랜드 (CUBE PET LAND) v9.6 — 연속 FTUE 온보딩(건너뛰기·이어하기) + 15초 3D 오프닝 시네마틱 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const V96 = D.V96;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ================================================================ 1) 연속 FTUE 사다리: 첫 간식 → 첫 전투/포획 → 첫 오락실 1판 → 첫 카페 꾸미기 */
D.STORY = [
  { id: 'friend', title: '첫 간식 주기', line: '광장 옆 야생 강아지에게 다가가 간식을 주고 첫 친구 만들기!', short: '강아지에게 간식 주기 →', say: '안녕! 나는 큐비. 광장 옆에 야생 강아지가 살아. 다가가서 간식을 주면 첫 친구가 될 거야!' },
  { id: 'battle', title: '첫 전투 / 포획', line: '결투장 브론즈 컵 1승 또는 야생 펫 한 마리 더 포획하기!', short: '결투장 1승 또는 포획 →', say: '첫 친구를 만들었어! 이제 결투장에서 브론즈 컵에 도전하거나, 다른 야생 펫을 포획해 봐!' },
  { id: 'arcade', title: '첫 오락실 1판', line: '오락실에 들어가 미니게임을 1판 플레이하기!', short: '오락실 미니게임 1판 →', say: '오락실에 신작 미니게임이 13종이나 열렸어! 한 판만 해 봐 — 코인·진화 사탕·오락실 티켓을 다 줘!' },
  { id: 'cafe', title: '첫 카페 꾸미기', line: '내 카페에 가구를 놓거나 펫에게 요리를 먹이기!', short: '카페 가구 놓기 또는 먹이기 →', say: '카페에 가구를 놓으면 매력도가 올라가고 손님과 팁이 찾아와. 요리를 먹이면 펫이 진화해!' }
];
D.advanceStory = function(stepId){
  const g = D.game; const s = D.STORY[g.story.step];
  if (!s || s.id !== stepId) return false;
  g.story.seen.push(s.id); g.story.step = Math.min(D.STORY.length, g.story.step + 1);
  if (g.story.step >= D.STORY.length) g.story.done = true;
  g.story.skipped = false; D.save();
  try { UI.refreshInfoChips && UI.refreshInfoChips(); UI.refreshHud && UI.refreshHud(); V96.refreshFtue && V96.refreshFtue(); } catch (e) {}
  const nxt = D.currentStory();
  if (nxt) setTimeout(() => { try { const lead = D.leader(); UI.toast('🎯 다음 목표: ' + nxt.title + ' — ' + nxt.line, 'good'); } catch (e) {} }, 700);
  return true;
};
D.currentStory = function(){ const g = D.game; if (g.story.skipped) return null; return g.story.done ? null : (D.STORY[g.story.step] || null); };
D.skipStory = function(){ const g = D.game; if (g.story.done) return false; g.story.skipped = true; g.story.stepBeforeSkip = g.story.step; D.save(); try { UI.refreshInfoChips && UI.refreshInfoChips(); UI.refreshHud && UI.refreshHud(); V96.refreshFtue(); } catch (e) {} try { UI.toast('온보딩을 건너뛰었어요 — 목표 칩에서 언제든 이어서 할 수 있어요!', 'good'); } catch (e) {} return true; };
D.resumeStory = function(){ const g = D.game; if (!g.story.skipped) return false; g.story.skipped = false; D.save(); try { UI.refreshInfoChips && UI.refreshInfoChips(); V96.refreshFtue(); const s = D.currentStory(); if (s && !document.querySelector('.v9-modal.open')) UI.toast('📜 온보딩 이어하기: ' + s.title + ' — ' + s.line, 'good'); } catch (e) {} return true; };

V96.refreshFtue = function(){
  const g = D.game; const bar = $('#v96FtueBar'); const ql = $('#questLine');
  const skipped = !!(g.story && g.story.skipped);
  if (ql) {
    ql.classList.toggle('ftue-skipped', skipped);
    if (!skipped && !g.story.done) {
      const s = D.currentStory(); const idx = D.STORY.findIndex(x => x.id === (s && s.id)) + 1;
      const st = $('#questText'); if (st && s) st.textContent = s.short || s.line;
      const badge = ql.querySelector('.ftue-step'); if (badge) badge.textContent = idx + '/' + D.STORY.length;
    }
  }
  let skip = $('#v96FtueSkip');
  if (!skip && ql && ql.parentNode) { skip = document.createElement('button'); skip.type = 'button'; skip.id = 'v96FtueSkip'; skip.className = 'v96-ftueskip'; skip.textContent = '건너뛰기'; ql.parentNode.insertBefore(skip, ql.nextSibling); skip.addEventListener('click', (e) => { e.stopPropagation(); D.skipStory(); }); }
  if (skip) skip.style.display = (!skipped && !g.story.done) ? '' : 'none';
  // 이어하기 칩 (건너뛴 경우에만)
  let rs = $('#v96FtueResume');
  if (!rs && ql && ql.parentNode) { rs = document.createElement('button'); rs.type = 'button'; rs.id = 'v96FtueResume'; rs.className = 'v96-ftueresume glass'; rs.textContent = '📜 온보딩 이어하기'; ql.parentNode.insertBefore(rs, ql.nextSibling); rs.addEventListener('click', () => D.resumeStory()); }
  if (rs) rs.style.display = skipped ? '' : 'none';
  V96.api.ftue = function(){ const s = D.currentStory(); return { step: g.story.step, total: D.STORY.length, done: !!g.story.done, skipped: !!g.story.skipped, cur: s ? s.id : null, short: s ? s.short : '', skipVisible: !!(skip && skip.style.display !== 'none'), resumeVisible: !!(rs && rs.style.display !== 'none'), questText: ($('#questText') || {}).textContent || '' }; };
  try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, { ftue: V96.api.ftue }); } catch (e) {}
};
V96.api = V96.api || {};
V96.api.ftue = function(){ try { V96.refreshFtue(); } catch (e) {} const g = D.game; const s = D.currentStory(); return { step: g.story.step, total: D.STORY.length, done: !!g.story.done, skipped: !!g.story.skipped, cur: s ? s.id : null, short: s ? s.short : '', questText: ($('#questText') || {}).textContent || '' }; };
V96.api.ftueSkip = function(){ D.skipStory(); return V96.api.ftue(); };
V96.api.ftueResume = function(){ D.resumeStory(); return V96.api.ftue(); };
V96.api.ftueAdvance = function(id){ D.advanceStory(id); return V96.api.ftue(); };

/* 진행 자동 감지: 오락실 1판 · 카페 · 포획 둘째 */
const _onArcadeEnd = W.onArcadeEnd;
W.onArcadeEnd = function(game, res){ try { D.advanceStory('arcade'); } catch (e) {} return _onArcadeEnd ? _onArcadeEnd.apply(this, arguments) : undefined; };
const _feed = D.feedDish;
D.feedDish = function(){ const r = _feed.apply(this, arguments); try { if (r && r.ok) D.advanceStory('cafe'); } catch (e) {} return r; };
const _grant = D.grantPet;
D.grantPet = function(key, opts){
  const r = _grant.apply(this, arguments);
  try { const g = D.game; if (r && !r.dup && g.captured.length >= 2 && g.story && g.story.step === 1) D.advanceStory('battle'); } catch (e) {}
  return r;
};
setTimeout(() => { try { V96.refreshFtue(); } catch (e) {} }, 1500);
setInterval(() => { try { if (D.app && D.app.mode === 'field') V96.refreshFtue(); } catch (e) {} }, 2500);

/* ================================================================ 2) 15초 3D 오프닝 시네마틱 (3비트 · 스킵 가능 · 코믹 클로즈업) */
const CS = V96.cut = { active: false, t: 0, beat: -1, skeleton: null, hero: null, pet: null, basket: null, done: null, el: null, wrapped: false, total: 15, lastTs: 0 };
const BEATS = [
  { dur: 5, cap: '햇살 가득한 큐브 펫 랜드 광장! 귀여운 펫들이 황금 간식 바구니를 두고 신나게 놀고 있어요!' },
  { dur: 5, cap: 'BOOM! 정체불명의 해골 도적이 나타나 간식과 펫 친구들을 낚아채 던전으로 사라졌다!!' },
  { dur: 5, cap: '"다 구하러 가자!" 모험가와 리드 큐브 펫이 힘차게 출발한다!' }
];
/* v9.9: 유니코드 이모지 대신 앱 공용 벡터 SVG 마시멜로 이모트 사용 */
function cutVemo(kind, cls){ try { const svg = (D.UI && D.UI._EMOTE_SVG && D.UI._EMOTE_SVG[kind]) || ''; return '<i class="cb-vemo emo-' + kind + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + svg + '</i>'; } catch (e) { return ''; } }
function shouldPlayCutscene(){ const f = D.game.flags || (D.game.flags = {}); return !f.cutsceneSeen && !f.cutsceneOff; }
function setupProps(){
  try {
    const T = W.title; if (!T || !T.scene) return;
    const bank = W.ASSETS.skeletons || {};
    const gltf = bank.warrior || bank.minion;
    if (gltf && window.THREE && THREE.SkeletonUtils) {
      const g = new THREE.Group();
      const model = THREE.SkeletonUtils.clone(gltf.scene); model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model); const rawH = Math.max(0.01, box.max.y - box.min.y); const sc = 2.15 / rawH; model.scale.setScalar(sc); model.position.y = -box.min.y * sc;
      model.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.frustumCulled = false; if (o.material) { const mm = o.material.clone(); if (mm.color) mm.color.lerp(new THREE.Color(0x7a3cff), 0.45); if (mm.emissive) { mm.emissive.setHex(0x6a1aff); mm.emissiveIntensity = 0.55; } o.material = mm; } } });
      g.add(model); g.position.set(9, 0, 1.2); g.visible = false; T.scene.add(g);
      const mixer = new THREE.AnimationMixer(model); const by = {}; (gltf.animations || []).forEach(c => by[c.name] = c);
      const take = (arr) => { for (const n of arr) if (by[n]) return mixer.clipAction(by[n]); return null; };
      CS.skeleton = { g, model, mixer, acts: { attack: take(['2H_Melee_Attack_Slice', '1H_Melee_Attack_Chop', 'Spellcast_Raise', 'Idle']), run: take(['Running_A', 'Walking_A', 'Idle']), cheer: take(['Cheer', '2H_Melee_Attack_Spin', 'Idle']) } };
      if (CS.skeleton.acts.run) CS.skeleton.acts.run.play();
    }
    const cls = (D.game.hero || {}).cls || 'knight';
    if (W.makeClassHero) { const h = W.makeClassHero(cls, { height: 1.45 }); if (h) { h.group.position.set(-1.1, 0, 2.9); h.group.rotation.y = 0.25; h.group.visible = false; T.scene.add(h.group); CS.hero = h; } }
    if (W.makePet) { const pt = W.makePet('dog', { height: 0.86 }); if (pt) { pt.group.position.set(0.35, 0, 2.95); pt.group.rotation.y = -0.2; pt.group.visible = false; T.scene.add(pt.group); CS.pet = pt; } }
    /* v10.0 (#42641): 황금 간식 바구니 — 비트1 중앙, 비트2 흔들림, 비트3 뚜껑 팝 + 반짝 간식 파티클 */
    {
      const gold = new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.65, roughness: 0.28, emissive: 0xffa000, emissiveIntensity: 0.55 });
      const goldL = new THREE.MeshStandardMaterial({ color: 0xffe98a, metalness: 0.55, roughness: 0.22, emissive: 0xffd45e, emissiveIntensity: 0.75 });
      const bg = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.36, 0.5, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xffc83d, metalness: 0.65, roughness: 0.28, emissive: 0xffa000, emissiveIntensity: 0.55, side: THREE.DoubleSide })); body.position.y = 0.26; bg.add(body);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.07, 20), gold); base.position.y = 0.04; bg.add(base);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.06, 10, 28), goldL); rim.rotation.x = Math.PI / 2; rim.position.y = 0.51; bg.add(rim);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.055, 10, 28, Math.PI), goldL); handle.position.y = 0.52; bg.add(handle);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.035, 8, 24), goldL); band.rotation.x = Math.PI / 2; band.position.y = 0.3; bg.add(band);
      const lid = new THREE.Group(); lid.position.set(0, 0.52, -0.54);
      const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.56, 0.2, 20), new THREE.MeshStandardMaterial({ color: 0xfff0c0, roughness: 0.7, emissive: 0xffe08a, emissiveIntensity: 0.3 })); cloth.position.set(0, 0.08, 0.54); lid.add(cloth);
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), goldL); knot.position.set(0, 0.22, 0.54); lid.add(knot); bg.add(lid);
      const snacks = [];
      for (let i = 0; i < 9; i++) {
        const mat = i % 2 ? goldL : new THREE.MeshStandardMaterial({ color: 0xff8a3d, roughness: 0.45, emissive: 0xff6a1a, emissiveIntensity: 0.45 });
        const sd = new THREE.Mesh(new THREE.DodecahedronGeometry(0.115, 0), mat); sd.position.set(Math.cos(i * 1.9) * 0.27, 0.44 + (i % 3) * 0.05, Math.sin(i * 1.9) * 0.27); sd.userData.bx = sd.position.x; sd.userData.bz = sd.position.z; sd.userData.by = sd.position.y; sd.userData.ph = i * 0.9; bg.add(sd); snacks.push(sd);
      }
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffd45e, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.set(2.0, 2.0, 1); glow.position.y = 0.45; bg.add(glow);
      const pl = new THREE.PointLight(0xffc83d, 1.6, 7, 2); pl.position.set(0, 1.0, 0.3); bg.add(pl);
      bg.position.set(0, 0.02, 1.35); bg.visible = false; T.scene.add(bg);
      CS.basket = { g: bg, lid, snacks, glow, pl };
    }
  } catch (e) { console.warn('[v96 cutscene props]', e); }
}
function cleanupProps(){
  try { const T = W.title; if (T && T.scene) { if (CS.skeleton) T.scene.remove(CS.skeleton.g); if (CS.hero) T.scene.remove(CS.hero.group); if (CS.pet) T.scene.remove(CS.pet.group); if (CS.basket) T.scene.remove(CS.basket.g); } } catch (e) {}
  CS.skeleton = null; CS.hero = null; CS.pet = null; CS.basket = null;
}
function setCutBeat(b){
  const m = CS.el; if (!m) return; CS.beat = b; m.setAttribute('data-beat', b);
  const cap = $('#v96CutCap'); if (cap) cap.textContent = BEATS[b].cap;
  m.querySelectorAll('.cut-dots i').forEach((d, i) => d.classList.toggle('on', i === b));
  try {
    if (b === 0) { V96.sfx('chime'); }
    if (b === 1) { m.classList.remove('flash'); void m.offsetWidth; m.classList.add('flash'); V96.sfx('boom'); V96.haptic([30, 40, 30]); }
    if (b === 2) { m.classList.remove('flash'); void m.offsetWidth; m.classList.add('flash'); V96.sfx('win'); V96.confetti(m, 36, ['#FFC83D', '#FF3D9C', '#3DE0FF', '#3DAD4A', '#FF8000']); if (CS.hero) { try { CS.hero.group.visible = true; CS.hero.play && CS.hero.play('Idle', 1); CS.hero.cheer && CS.hero.cheer(); } catch (e) {} } if (CS.pet) { try { W.petMotion && W.petMotion(CS.pet, 'flip'); } catch (e) {} } }
  } catch (e) {}
}
function cutStep(){
  if (!CS.active) return;
  const now = performance.now(); const rdt = CS.lastTs ? Math.min(1.2, (now - CS.lastTs) / 1000) : 0; CS.lastTs = now;
  CS.t += rdt; const t = CS.t; const total = CS.total;
  const b = t < 5 ? 0 : t < 10 ? 1 : 2; if (b !== CS.beat) setCutBeat(b);
  const bar = $('#v96CutBar'); if (bar) bar.style.width = Math.min(100, t / total * 100) + '%';
  try {
    const T = W.title; const u = b === 0 ? t / 5 : b === 1 ? (t - 5) / 5 : (t - 10) / 5;
    if (T && T.cam) {
      if (b === 0) { T.cam.fov = 46; T.cam.position.set(Math.sin(t * 0.7) * 0.5, 2.05 - u * 0.3, 6.6 - u * 1.1); T.cam.lookAt(0, 1.0, 1.35); }
      else if (b === 1) { T.cam.fov = 40; T.cam.position.set(1.4 + u * 0.4, 2.5, 4.6 - u * 0.7); T.cam.lookAt(0.15, 1.35, 1.3); }
      else { T.cam.fov = 48 + u * 6; T.cam.position.set(Math.sin(u * 0.8) * 0.5, 1.95 + u * 0.6, 5.4 + u * 2.4); T.cam.lookAt(-0.15, 1.12, 2.0); }
      T.cam.updateProjectionMatrix();
    }
    if (CS.skeleton) {
      const S = CS.skeleton; S.g.visible = b >= 1;
      if (b === 1) {
        S.g.position.set(6.8 - u * 7.6, 0.5 + Math.sin(Math.min(1, u * 1.4) * Math.PI) * 1.9, 1.45 + u * 0.4); S.g.rotation.set(0, -1.35, Math.sin(u * Math.PI * 2) * 0.15);
        if (!S._atkPlayed && S.acts.attack) { S._atkPlayed = true; try { S.acts.attack.reset().play(); } catch (e) {} }
      } else if (b === 2) {
        S.g.position.set(-3.5 + u * 4.5, 2.0 + u * 3.4, 1.0 - u * 7); S.g.rotation.set(0, 0.8, 0);
        if (!S._runPlayed) { S._runPlayed = true; try { S.acts.run && S.acts.run.reset().play(); } catch (e) {} }
      } else { S._atkPlayed = false; S._runPlayed = false; }
      try { S.mixer.update(1 / 60); } catch (e) {}
    }
    /* v9.9: 히어로·리드 펫은 3번째 비트(출발!)에서만 등장 — Idle→Cheer 클립을 실제로 진행시켜 T-포즈 0 */
    if (CS.hero) {
      CS.hero.group.visible = b === 2;
      if (b === 2) { CS.hero.group.position.y = Math.abs(Math.sin(u * Math.PI * 3)) * 0.12; CS.hero.group.rotation.y = -0.35 + Math.sin(u * Math.PI * 2) * 0.12; CS.hero.update(1 / 60); }
    }
    if (CS.pet) { CS.pet.group.visible = b === 2; if (b === 2) { CS.pet.group.position.y = Math.abs(Math.sin(u * Math.PI * 4 + 0.6)) * 0.22; CS.pet.group.rotation.y = 0.35; CS.pet.setState && CS.pet.setState('cheer'); CS.pet.update && CS.pet.update(1 / 60); } }
    if (CS.basket) {
      const B = CS.basket, g = B.g; g.visible = true;
      if (b === 0) {
        g.position.set(0, 0.02 + Math.sin(t * 2.2) * 0.04, 1.35); g.rotation.set(0, Math.sin(t * 0.8) * 0.28, 0); g.scale.setScalar(1);
        B.lid.rotation.x = 0; B.glow.material.opacity = 0.38 + 0.14 * Math.sin(t * 4); B.pl.intensity = 1.5;
        B.snacks.forEach((sd, i) => { sd.visible = true; sd.position.set(sd.userData.bx, sd.userData.by + Math.sin(t * 3 + sd.userData.ph) * 0.03, sd.userData.bz); });
      } else if (b === 1) {
        const u1 = (t - 5) / 5;
        g.position.set(Math.sin(t * 46) * 0.07 * (0.4 + u1), 0.02, 1.35 + u1 * 0.35); g.rotation.set(Math.sin(t * 38) * 0.08, Math.sin(t * 30) * 0.16, Math.sin(t * 44) * 0.1); g.scale.setScalar(1 + u1 * 0.05);
        B.lid.rotation.x = -Math.abs(Math.sin(t * 9)) * 0.12; B.glow.material.opacity = 0.55; B.pl.intensity = 1.9;
        B.snacks.forEach((sd, i) => { sd.visible = true; sd.position.set(sd.userData.bx + Math.sin(t * 40 + i) * 0.02, sd.userData.by + Math.abs(Math.sin(t * 12 + i)) * 0.04, sd.userData.bz); });
      } else {
        const u2 = u;
        g.position.set(0, 0.02 + Math.abs(Math.sin(u2 * Math.PI * 2)) * 0.09, 1.35); g.rotation.set(0, u2 * 0.55, 0); g.scale.setScalar(1 + Math.min(0.14, u2 * 0.5));
        B.lid.rotation.x = -Math.min(1.35, u2 * 5.0); B.glow.material.opacity = 0.8; B.pl.intensity = 2.6;
        B.snacks.forEach((sd, i) => { const k = Math.min(1, u2 * 2.2); sd.visible = true; sd.position.set(sd.userData.bx * (1 + k * 1.6), sd.userData.by + k * k * (0.9 + (i % 3) * 0.35) + Math.sin(t * 6 + i) * 0.05, sd.userData.bz * (1 + k * 1.6)); sd.rotation.y = t * 4 + i; });
      }
    }
  } catch (e) {}
  if (t >= total) finishCutscene(false);
}
function finishCutscene(skipped){
  if (!CS.active) return; CS.active = false;
  document.body.classList.remove('cutting');
  cleanupProps();
  try { const el = CS.el; if (el) { el.classList.add('out'); setTimeout(() => { try { el.remove(); } catch (e) {} }, 420); } } catch (e) {}
  CS.el = null;
  try { const f = D.game.flags || (D.game.flags = {}); f.cutsceneSeen = true; D.save(); } catch (e) {}
  const cb = CS.done; CS.done = null;
  if (typeof cb === 'function') setTimeout(() => { try { cb(skipped); } catch (e) { console.error('[v96 cutscene cb]', e); } }, skipped ? 60 : 420);
}
V96.openCutscene = function(onDone){
  if (CS.active) return false;
  const m = document.createElement('div'); m.id = 'v96Cutscene'; m.className = 'v96-cut'; m.setAttribute('aria-hidden', 'false');
  m.innerHTML =
    '<div class="cut-vignette"></div><div class="cut-flash"></div>' +
    '<div class="cut-letterbox top"></div><div class="cut-letterbox bot"></div>' +
    '<div class="cut-topbar"><div class="cut-badge">OPENING</div><div class="cut-dots"><i class="on"></i><i></i><i></i></div><button type="button" class="cut-skip" id="v96CutSkip">건너뛰기 ▶</button></div>' +
    '<div class="cut-beat cut-b1"><div class="cb-emotes">' + cutVemo('heart') + cutVemo('music') + cutVemo('star') + '</div></div>' +
    '<div class="cut-beat cut-b2">' + cutVemo('exclamation', 'cb-alert') + '<span class="cb-boom">BOOM!</span><span class="cb-steal">해골 도적 등장! 간식을 낚아챘다!</span>' + cutVemo('anger') + '</div>' +
    '<div class="cut-beat cut-b3">' + cutVemo('spark') + cutVemo('star') + '</div>' +
    '<div class="cut-caption"><p id="v96CutCap"></p></div>' +
    '<div class="cut-progress"><i id="v96CutBar"></i></div>';
  document.body.appendChild(m); document.body.classList.add('cutting');
  CS.active = true; CS.t = 0; CS.beat = -1; CS.el = m; CS.done = onDone || null; CS.lastTs = performance.now();
  setupProps();
  const skip = () => { try { V96.sfx('cancel'); } catch (e) {} finishCutscene(true); };
  $('#v96CutSkip').addEventListener('click', skip);
  if (!CS.wrapped) {
    CS.wrapped = true; const _ut = W.updateTitle;
    W.updateTitle = function(dt){ const r = _ut.apply(this, arguments); try { if (CS.active) cutStep(); } catch (e) {} return r; };
  }
  setCutBeat(0);
  return true;
};

/* 새 게임 흐름: 캐릭터 선택 '이 캐릭터로 시작!' → 15초 시네마틱 → 필드 */
const _openCreator = UI.openCreator;
if (_openCreator) {
  UI.openCreator = function(opts){
    opts = Object.assign({}, opts || {});
    if (opts.mode === 'new' || (!opts.mode && !D.game.creatorDone)) {
      const orig = opts.onDone;
      opts.onDone = function(){
        const args = arguments;
        if (shouldPlayCutscene() && !D.game.flags.cutsceneOff) {
          try { V96.openCutscene(() => { if (typeof orig === 'function') orig.apply(this, args); }); return; } catch (e) { console.warn('[v96 cutscene]', e); }
        }
        if (typeof orig === 'function') return orig.apply(this, args);
      };
    }
    const r = _openCreator.call(this, opts);
    try { UI._creatorOpenedAt = performance.now() + 700; } catch (e) {} // v9.6: 터치 합성 클릭(고스트 탭)이 '이 캐릭터로 시작!'을 누르지 않게 가드 연장
    return r;
  };
}
V96.api.cutscenePlay = function(){ try { V96.openCutscene(() => {}); return { active: CS.active, beat: CS.beat }; } catch (e) { return { active: false, err: String(e) }; } };
V96.api.cutsceneSkip = function(){ const b = document.getElementById('v96CutSkip'); if (b) { b.click(); return true; } return false; };
V96.api.cutsceneState = function(){ const el = document.getElementById('v96Cutscene'); return { active: CS.active, beat: CS.beat, t: +CS.t.toFixed(2), hasSkip: !!document.getElementById('v96CutSkip'), caption: (document.getElementById('v96CutCap') || {}).textContent || '', beatAttr: el ? el.getAttribute('data-beat') : null, flash: !!(el && el.classList.contains('flash')) }; };
setTimeout(() => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} }, 0);
window.addEventListener('DOMContentLoaded', () => { try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, V96.api); } catch (e) {} });

})(window.CPL);
