/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v9.6 — 연속 FTUE 온보딩(건너뛰기·이어하기) + 15초 3D 오프닝 시네마틱 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI;
const V96 = D.V96;
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ================================================================ 1) 연속 FTUE 사다리: 첫 간식 → 첫 전투/포획 → 첫 오락실 1판 → 첫 카페 꾸미기 */
D.STORY = [
  { id:'friend', title:'남겨 둔 간식', line:'광장 옆 야생 펫에게 간식을 건네세요.', short:'야생 펫에게 간식 주기 →', say:'아까 그 발소리예요. 광장 옆 펫에게 다가가 간식을 건네 볼까요?' },
  { id:'battle', title:'둘이서 첫 나들이', line:'친구를 한 마리 더 만나거나 브론즈 컵에서 한 번 이기세요.', short:'새 친구 만나기 또는 브론즈 컵 1승 →', say:'어느새 발걸음이 나란해졌어요. 친구를 더 만날까요? 둘이서 결투장에 가도 좋아요.' },
  { id:'arcade', title:'오락실에서 들려온 소리', line:'오락실에서 마음에 드는 게임을 한 판 해 보세요.', short:'오락실에서 한 판 놀기 →', say:'펫이 오락실 앞에서 걸음을 멈췄어요. 불빛이 반짝일 때마다 귀가 쫑긋해요.' },
  { id:'cafe', title:'우리 둘의 단골 자리', line:'카페에 가구를 놓거나 펫에게 요리를 먹이세요.', short:'카페 꾸미기 또는 요리 먹이기 →', say:'처음엔 간식 하나에도 망설이더니 이젠 옆에 딱 붙어 있네요. 카페에 우리 자리를 만들어요.' }
];
D.advanceStory = function(stepId){
  const g = D.game; const s = D.STORY[g.story.step];
  if (!s || s.id !== stepId) return false;
  g.story.seen.push(s.id); g.story.step = Math.min(D.STORY.length, g.story.step + 1);
  if (g.story.step >= D.STORY.length) g.story.done = true;
  g.story.skipped = false; D.save();
  try { UI.refreshInfoChips && UI.refreshInfoChips(); UI.refreshHud && UI.refreshHud(); V96.refreshFtue && V96.refreshFtue(); } catch (e) {}
  const nxt = D.currentStory();
  setTimeout(() => {
    if (!g.story.skipped && D.currentStory() === nxt) {
      UI.toast(nxt ? nxt.line : '광장에서 만난 작은 친구가 오늘은 먼저 옆자리를 내어 줬어요.', 'good');
    }
  }, 700);
  return true;
};
D.currentStory = function(){ const g = D.game; if (g.story.skipped) return null; return g.story.done ? null : (D.STORY[g.story.step] || null); };
D.skipStory = function(){ const g = D.game; if (g.story.done) return false; g.story.skipped = true; g.story.stepBeforeSkip = g.story.step; D.save(); try { UI.refreshInfoChips && UI.refreshInfoChips(); UI.refreshHud && UI.refreshHud(); V96.refreshFtue(); } catch (e) {} try { UI.toast('목표 칩에서 언제든 이어서 해요', 'good skip-note'); } catch (e) {} return true; };
D.resumeStory = function(){ const g = D.game; if (!g.story.skipped) return false; g.story.skipped = false; D.save(); try { UI.refreshInfoChips && UI.refreshInfoChips(); V96.refreshFtue(); const s = D.currentStory(); if (s && !document.querySelector('.v9-modal.open')) UI.toast('목표 이어하기: ' + s.title + ' — ' + s.line, 'good'); } catch (e) {} return true; };

V96.refreshFtue = function(){
  const g = D.game; const bar = $('#v96FtueBar'); const ql = $('#questLine');
  const skipped = !!(g.story && g.story.skipped);
  if (ql) {
    ql.classList.toggle('ftue-skipped', skipped);
    if (!skipped && !g.story.done) {
      const s = D.currentStory(); const idx = D.STORY.findIndex(x => x.id === (s && s.id)) + 1;
      /* v141(43895): 펼침 카드 1줄에 건너뛰기 칩까지 함께 들어가는 간결 표기(UI.objectiveText — ①~④)로 통일.
         s.short(예: '카페 꾸미기 또는 요리 먹이기 →')를 덮어쓰면 목표 줄이 건너뛰기 칩에 가려지거나 잘렸다. */
      const st = $('#questText'); if (st && s) st.textContent = (UI.objectiveText && UI.objectiveText()) || s.short || s.line;
      const badge = ql.querySelector('.ftue-step'); if (badge) badge.textContent = idx + '/' + D.STORY.length;
    }
  }
  let skip = $('#v96FtueSkip');
  if (!skip && ql && ql.parentNode) { skip = document.createElement('button'); skip.type = 'button'; skip.id = 'v96FtueSkip'; skip.className = 'v96-ftueskip v96-ftuechip'; skip.textContent = '건너뛰기'; ql.parentNode.insertBefore(skip, ql.nextSibling); skip.addEventListener('click', (e) => { e.stopPropagation(); D.skipStory(); }); }
  if (skip) skip.style.display = (!skipped && !g.story.done) ? '' : 'none';
  // 이어하기 칩 (건너뛴 경우에만)
  let rs = $('#v96FtueResume');
  if (!rs && ql && ql.parentNode) { rs = document.createElement('button'); rs.type = 'button'; rs.id = 'v96FtueResume'; rs.className = 'v96-ftueresume v96-ftuechip glass'; rs.textContent = '이어하기'; rs.setAttribute('aria-label', '목표 이어하기'); ql.parentNode.insertBefore(rs, ql.nextSibling); rs.addEventListener('click', () => D.resumeStory()); }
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

/* ================================================================ 2) 15초 3D 오프닝 시네마틱 (3비트 · 스킵 가능 · 첫 만남) */
const CS = V96.cut = { active: false, t: 0, beat: -1, hero: null, pet: null, basket: null, done: null, el: null, wrapped: false, total: 15, lastTs: 0 };
/* v9.9: 유니코드 이모지 대신 앱 공용 벡터 SVG 마시멜로 이모트 사용 */
function cutVemo(kind, cls){ try { const svg = (D.UI && D.UI._EMOTE_SVG && D.UI._EMOTE_SVG[kind]) || ''; return '<i class="cb-vemo emo-' + kind + (cls ? ' ' + cls : '') + '" aria-hidden="true">' + svg + '</i>'; } catch (e) { return ''; } }
function shouldPlayCutscene(){ const f = D.game.flags || (D.game.flags = {}); return !f.cutsceneSeen && !f.cutsceneOff; }
/* v146 (#65237): 오프닝 컷신 전용 무대 — 컷신 동안만 적용하고 cleanupProps 에서 100% 원복한다.
   · 베이지 보도블록(코블) → 화사한 햇살 잔디 + 축제 러그 + 꽃밭
   · 잿빛 분수(그룹·물줄기) 숨김 → 먼 성·풍차·오락실·초원이 한눈에
   · 오락실 건물·ARCADE 마퀴 간판만 왼쪽으로 살짝 이동 → 프레임에 'ARCADE' 전체가 들어온다 */
function applyCutStage(T){
  const sc = T && T.scene; if (!sc) return;
  const srgb = (hex) => { const c = new THREE.Color(hex); try { if (c.convertSRGBToLinear) c.convertSRGBToLinear(); } catch (e) {} return c; };
  const stage = CS.stage = { hides: [], moved: [], group: null };
  const hide = (o) => { if (!o) return; stage.hides.push({ o, v: o.visible }); o.visible = false; };
  /* 1) 중앙 보도블록(코블) 숨김 */
  try {
    let cob = null;
    sc.traverse(o => { if (!cob && o.isMesh && o.material && o.material.map === W.tex.cobble && Math.abs(o.position.z - 3.2) < 0.01) cob = o; });
    if (cob) hide(cob);
  } catch (e) {}
  /* 2) 잿빛 분수(그룹 + 물줄기 방울 40개) 숨김 */
  try {
    sc.children.forEach(o => {
      if (o.isGroup && Math.abs(o.position.x) < 0.01 && Math.abs(o.position.z + 1.6) < 0.01) hide(o);
      else if (o.isMesh && o.geometry && o.geometry.type === 'SphereGeometry' && o.geometry.parameters && Math.abs((o.geometry.parameters.radius || 0) - 0.045) < 0.003) hide(o);
    });
  } catch (e) {}
  /* 3) 오락실 건물 + ARCADE 간판을 컷신 프레이밍용으로 왼쪽 1.6m (종료 시 원복) */
  try {
    if (T.arcadeSign) { stage.moved.push({ o: T.arcadeSign, x: T.arcadeSign.position.x }); T.arcadeSign.position.x -= 1.6; }
    sc.children.forEach(o => {
      if (o !== T.arcadeSign && Math.abs(o.position.x - 4.5) < 0.01 && Math.abs(o.position.z + 17.5) < 0.01) { stage.moved.push({ o, x: o.position.x }); o.position.x -= 1.6; }
    });
  } catch (e) {}
  /* 4) 컷신 전용 초원 세트: 햇살 잔디 디스크 + 축제 러그 + 꽃밭 + 풀숲 */
  try {
    const g = new THREE.Group(); g.name = 'v146CutStage'; stage.group = g;
    /* 잔디 — 타이틀 잔디와 같은 타일 스케일(11.5m/타일)로 이어 붙여 경계 이음매 최소화 */
    const gTex = W.tex.grass.clone(); gTex.needsUpdate = true; gTex.wrapS = gTex.wrapT = THREE.RepeatWrapping; gTex.repeat.set(1.5, 1.5);
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(8.6, 56), new THREE.MeshStandardMaterial({ map: gTex, color: srgb(0xc3e994), roughness: 0.94, envMapIntensity: 0.14 }));
    lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, 0.022, 3.2); lawn.receiveShadow = true; g.add(lawn);
    /* 축제 러그 — 딥틸·크림·허니골드 동심원 + 태양 문양 (CanvasTexture) */
    const rc = document.createElement('canvas'); rc.width = 512; rc.height = 512;
    const rx = rc.getContext('2d'); const RC = 256;
    const ring = (r, col) => { rx.beginPath(); rx.arc(RC, RC, r, 0, Math.PI * 2); rx.fillStyle = col; rx.fill(); };
    ring(256, '#F3B93A'); ring(246, '#FFF6DC'); ring(238, '#2B7C6D'); ring(226, '#FFF3D4');
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; rx.beginPath(); rx.arc(RC + Math.cos(a) * 206, RC + Math.sin(a) * 206, 7, 0, Math.PI * 2); rx.fillStyle = i % 2 ? '#F3B93A' : '#FF8E6E'; rx.fill(); }
    ring(150, '#FFE7A8'); ring(142, '#F3B93A'); ring(132, '#FFF6DC');
    for (let i = 0; i < 12; i++) { rx.save(); rx.translate(RC, RC); rx.rotate(i / 12 * Math.PI * 2); rx.beginPath(); rx.moveTo(0, -48); rx.lineTo(14, -68); rx.lineTo(0, -122); rx.lineTo(-14, -68); rx.closePath(); rx.fillStyle = i % 2 ? '#FFC83D' : '#FFB02E'; rx.fill(); rx.restore(); }
    ring(56, '#FFF6DC'); ring(46, '#F3B93A'); ring(22, '#FFF6DC');
    const rTex = new THREE.CanvasTexture(rc); rTex.encoding = THREE.sRGBEncoding; rTex.anisotropy = 4;
    const rug = new THREE.Mesh(new THREE.CircleGeometry(2.75, 56), new THREE.MeshStandardMaterial({ map: rTex, roughness: 0.9, envMapIntensity: 0.12, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(0.25, 0.04, 1.85); rug.receiveShadow = true; g.add(rug);
    /* 꽃밭 — 꽃송이 500 + 노란 꽃술 500 (InstancedMesh 2콜) · 러그 바깥 테두리 120 + 먼 들판 320 + 포그라운드 60 */
    const fN = 500, fGeo = new THREE.SphereGeometry(1, 7, 5);
    const fMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72, envMapIntensity: 0.18 });
    const flowers = new THREE.InstancedMesh(fGeo, fMat, fN); flowers.frustumCulled = false;
    const fCols = [0xff7fa8, 0xff9a6b, 0xfffbf0, 0xc79bf5, 0x7cd0ff, 0xff6b8a];
    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3();
    const rng = D._rng ? D._rng(14602) : (() => { let s = 14602; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();
    const inPath = (fx, fz) => { const dx = (fx - 0.4) / 2.2, dz = (fz + 8.2) / 0.8; return dx * dx + dz * dz < 1.1; };
    let fi = 0, guard = 0; const placed = [];
    while (fi < fN && guard++ < 9000) {
      let fx, fz, sc1, py;
      if (fi < 120) { /* 러그 바깥 잔디 테두리 */
        const a = rng() * Math.PI * 2, rr = 3.1 + rng() * 5.2; fx = 0.25 + Math.cos(a) * rr; fz = 1.85 + Math.sin(a) * rr * 0.92; sc1 = 0.048 + rng() * 0.042; py = 0.025 + sc1 * 0.45;
        if (Math.hypot(fx - 0.25, fz - 1.85) < 3.0) continue;
      } else if (fi < 440) { /* 먼 들판 꽃밭 — 성·풍차·오락실 앞 초원 */
        fx = (rng() * 2 - 1) * 11.5; fz = -6.2 - rng() * 11.8; sc1 = 0.06 + rng() * 0.06; py = 0.05 + sc1 * 0.4;
        if (inPath(fx, fz)) continue;
        if (Math.hypot(fx, fz - 3.2) < 8.7) continue;
      } else { /* 카메라 앞쪽 포그라운드 꽃 */
        fx = (rng() * 2 - 1) * 3.6; fz = 4.6 + rng() * 2.6; sc1 = 0.038 + rng() * 0.036; py = 0.025 + sc1 * 0.45;
        if (Math.hypot(fx - 0.25, fz - 1.85) < 2.95) continue;
      }
      p4.set(fx, py, fz); s4.set(sc1, sc1 * 0.62, sc1); q4.identity(); m4.compose(p4, q4, s4); flowers.setMatrixAt(fi, m4);
      try { flowers.setColorAt(fi, srgb(fCols[(fi * 7 + 3) % fCols.length])); } catch (e) {}
      placed.push([fx, py, fz, sc1]); fi++;
    }
    flowers.count = fi; if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true; g.add(flowers);
    const centers = new THREE.InstancedMesh(fGeo, new THREE.MeshStandardMaterial({ color: srgb(0xffd84a), roughness: 0.7, envMapIntensity: 0.15 }), fi); centers.frustumCulled = false;
    for (let ci = 0; ci < fi; ci++) { const q = placed[ci], cs = q[3] * 0.44; p4.set(q[0], q[1] + q[3] * 0.40, q[2]); s4.set(cs, cs * 0.7, cs); q4.identity(); m4.compose(p4, q4, s4); centers.setMatrixAt(ci, m4); }
    centers.instanceMatrix.needsUpdate = true; g.add(centers);
    sc.add(g);
  } catch (e) { console.warn('[v146 cut stage]', e); }
}
function setupProps(){
  try {
    const T = W.title; if (!T || !T.scene) return; applyCutStage(T);
    // Keep ambient title actors and their speech bubbles out of this scene.
    CS.extras = T.pets;
    CS.visibility = T.pets.map(({pet}) => pet.group.visible);
    T.pets.forEach(({pet}) => { pet.group.visible = false; });
    T.pets = [];
    CS.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { CS._hemi = T.scene.children.find(o => o.isHemisphereLight) || null; CS._prevExp = W.renderer ? W.renderer.toneMappingExposure : 1.0; } catch (e) { CS._hemi = null; CS._prevExp = 1.0; }
    const cls = (D.game.hero || {}).cls || 'knight';
    if (W.makeClassHero) { const h = W.makeClassHero(cls, { height: 1.45 }); if (h) { h.group.position.set(-1.1, 0, 2.9); h.group.rotation.y = 0.25; h.group.visible = false; T.scene.add(h.group); CS.hero = h; } }
    if (W.makePet) { const lead = D.leader?.(); const pt = W.makePet(lead?.key || 'dog', { height: 0.86 }); if (pt) { pt.group.position.set(0.35, 0, 2.95); pt.group.rotation.y = -0.2; pt.group.visible = false; T.scene.add(pt.group); CS.pet = pt; } }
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
      /* v146 (#65237): 뚜껑 덮개가 열리면 허연 원판으로 보이던 문제 — 작고 따뜻한 황금 돔 뚜껑으로 교체 */
      const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.38, 0.16, 20), new THREE.MeshStandardMaterial({ color: 0xffc23d, metalness: 0.5, roughness: 0.32, emissive: 0xff9a14, emissiveIntensity: 0.18 })); cloth.position.set(0, 0.08, 0.54); lid.add(cloth);
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), goldL); knot.position.set(0, 0.18, 0.54); lid.add(knot); bg.add(lid);
      const snacks = [];
      for (let i = 0; i < 9; i++) {
        const mat = i % 2 ? goldL : new THREE.MeshStandardMaterial({ color: 0xff8a3d, roughness: 0.45, emissive: 0xff6a1a, emissiveIntensity: 0.45 });
        const sd = new THREE.Mesh(new THREE.DodecahedronGeometry(0.115, 0), mat); sd.position.set(Math.cos(i * 1.9) * 0.27, 0.44 + (i % 3) * 0.05, Math.sin(i * 1.9) * 0.27); sd.userData.bx = sd.position.x; sd.userData.bz = sd.position.z; sd.userData.by = sd.position.y; sd.userData.ph = i * 0.9; bg.add(sd); snacks.push(sd);
      }
      /* v146 (#65237): 허연 가산광 플레어 스프라이트 제거 → 작고 따뜻한 황금 스파크 10개 */
      const sparks = [];
      const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0 });
      for (let i = 0; i < 10; i++) { const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.062, 0), sparkMat); sp.position.set(0, 0.8, 0); bg.add(sp); sparks.push(sp); }
      const pl = new THREE.PointLight(0xffc83d, 1.6, 7, 2); pl.position.set(0, 1.0, 0.3); bg.add(pl);
      bg.position.set(0, 0.02, 1.35); bg.visible = false; T.scene.add(bg);
      CS.basket = { g: bg, lid, snacks, sparks, pl };
    }
  } catch (e) { console.warn('[v96 cutscene props]', e); }
}
function cleanupProps(){
  if (CS.extras) {
    W.title.pets = CS.extras;
    CS.extras.forEach(({pet},i) => { pet.group.visible = CS.visibility[i]; });
    CS.extras = null;
  }
  try { const T = W.title; if (T && T.scene) { if (CS.hero) { if(CS.hero.dispose)CS.hero.dispose(); else {CS.hero.mixer?.stopAllAction();CS.hero.mixer?.uncacheRoot(CS.hero.model); CS.hero.model?.traverse(o=>{if(o.isMesh)o.material?.dispose();});} T.scene.remove(CS.hero.group); } if (CS.pet) { CS.pet.dispose?.(); CS.pet.mats?.forEach(m=>m.dispose()); T.scene.remove(CS.pet.group); } if (CS.basket) { T.scene.remove(CS.basket.g); const mats=new Set(); CS.basket.g.traverse(o=>{o.geometry?.dispose(); if(o.material)mats.add(o.material);}); mats.forEach(m=>m.dispose()); } } } catch (e) {}
  CS.hero = null; CS.pet = null; CS.basket = null;
  /* v146: 컷신 전용 무대(잔디·러그·꽃밭·분수 숨김·오락실 이동) 원복 */
  try {
    const st = CS.stage;
    if (st) {
      if (st.hides) st.hides.forEach(h => { try { h.o.visible = h.v; } catch (e) {} });
      if (st.moved) st.moved.forEach(m => { try { m.o.position.x = m.x; } catch (e) {} });
      if (st.group && W.title && W.title.scene) {
        const sc = W.title.scene; sc.remove(st.group);
        const mats = new Set(); st.group.traverse(o => { try { if (o.geometry) o.geometry.dispose(); if (o.material) mats.add(o.material); } catch (e) {} });
        mats.forEach(m => { try { if (m.map && m.map !== W.tex.grass && m.map.dispose) m.map.dispose(); if (m.dispose) m.dispose(); } catch (e) {} });
      }
    }
  } catch (e) {}
  CS.stage = null;
  /* v105: 시네마용 PBR 조명/노출 원복 */
  try { if (W.title && W.title.sun) W.title.sun.intensity = 1.05; if (CS._hemi) CS._hemi.intensity = 0.46; if (W.renderer) W.renderer.toneMappingExposure = (CS._prevExp != null ? CS._prevExp : 1.0); } catch (e) {}
}
function setCutBeat(beat){
  CS.beat = beat;
  CS.el.dataset.beat = beat;
  if (beat === 0) V96.sfx('chime');
}
function cutStep(dt){
  if (!CS.active) return;
  const frame = CS.timeline.step(document.hidden ? 0 : dt);
  CS.t = frame.t;
  if (frame.done) return;
  const t = frame.t, delta = frame.paused || document.hidden ? 0 : Math.min(.1, dt);
  const ease = (a,b) => THREE.MathUtils.smoothstep(t,a,b);
  const approach = ease(2.3,5.0), trot = ease(9.4,11.9);
  /* v105: 간식 앞에서 멈춰 고개 숙여 냠냠(6.25~6.95) → 기쁘게 폴짝(7.0~8.3) → 영웅 옆으로 합류 */
  const eatAmt = THREE.MathUtils.smoothstep(t, 6.25, 6.85), eatDone = t >= 6.95;
  const hopT = Math.max(0, t - 7.0); const hop = (hopT > 0 && hopT < 1.35) ? Math.abs(Math.sin(hopT / 0.42 * Math.PI)) * Math.max(0, 1 - hopT / 1.5) : 0;
  const close = CS.reduced ? 0 : ease(0,6) - ease(10,14.8);
  const cam = W.title.cam;
  /* v105: 본게임 PBR 색톤 — v146: 햇살 왕국 초원이 화사하게 보이도록 하늘광·노출 소폭 상향 */
  try { if (W.title.sun) W.title.sun.intensity = 1.42; if (CS._hemi) CS._hemi.intensity = 0.34; if (W.renderer) W.renderer.toneMappingExposure = 1.08; } catch (e) {}
  /* v146 (#65237): 살짝 뒤로/넓게 — ARCADE 간판·풍차·먼 성·오락실·꽃밭이 한 프레임에 넉넉히 (fov 40→46 · 거리 4.42→4.9/aspect · 시선 살짝右) */
  cam.aspect = window.innerWidth / Math.max(1, window.innerHeight);
  cam.fov = 46;
  const distance = Math.max(4.5, 4.9 / cam.aspect) - close * 0.30;
  cam.position.set(0.45 - close * 0.15, 2.50 - close * 0.50, 2.15 + distance);
  cam.lookAt(0.30, 0.78 - close * 0.12, 2.15);
  cam.updateProjectionMatrix();
  if (CS.hero) {
    const h = CS.hero;
    h.group.visible = true;
    if (h.prop) h.prop.visible = false;
    if (h.shieldProp) h.shieldProp.visible = false;
    h.group.position.set(-0.88,0.035,2.0);
    h.group.rotation.y = 0.35 + 0.72 * ease(3.6,5.1);
    h.update(delta);
  }
  if (CS.pet) {
    const p = CS.pet;
    p.group.visible = true;
    /* 간식 앞에서 멈추고(도착 0.95, 2.0) → 고개 숙여 냠냠 → 제자리 폴짝 → 영웅 옆(0.44, 2.41)으로 합류 — 어느 순간에도 간식을 밟지 않는다 */
    let px = 1.95 - approach * 1.0 - trot * 0.51;
    let pz = 1.1 + approach * 0.90 + trot * 0.41;
    if (eatAmt > 0 && !eatDone) { px -= eatAmt * 0.16; pz += eatAmt * 0.12; }
    p.group.position.set(px, 0.035 + hop * 0.17, pz);
    p.group.rotation.y = -0.7 - 0.48 * approach + 0.26 * ease(6,8) - 0.28 * trot - (eatAmt > 0 && !eatDone ? 0.3 * eatAmt : 0);
    p.group.rotation.x = (eatAmt > 0 && !eatDone ? 0.52 * eatAmt : 0) + hop * 0.10;
    const _sq = 1 + hop * 0.12; p.group.scale.set(1 / Math.sqrt(_sq), _sq, 1 / Math.sqrt(_sq));
    p.setState?.((t > 2.3 && t < 5.0) || (t > 9.4 && t < 11.9) ? 'walk' : (hopT > 0 && hopT < 1.35 ? 'cheer' : 'idle'));
    p.update?.(delta);
  }
  /* 냠냠 하트/POP · 포식 폴짝 · 합류 POP — 시네마 중(body.cutting)에는 #emoteLayer 가 숨겨지므로 CPL_POP(이중 스티커)로 띄운다 */
  const cutPop = (txt, sub, kind, wx, wy, wz) => { try { const cam = W.title.cam; const v = new THREE.Vector3(wx, wy, wz).project(cam); const sx = (v.x * 0.5 + 0.5) * window.innerWidth, sy = (-v.y * 0.5 + 0.5) * window.innerHeight; if (window.CPL_POP) window.CPL_POP.show(txt, sub, kind, sx, sy); } catch (e) {} };
  /* v146 (#65237): 배지가 펫 얼굴을 덮지 않게 살짝 위·오른쪽으로 비켜 배치 */
  if (!CS._ate && t >= 6.35) { CS._ate = true; cutPop('냠!', '냠냠', 'levelup', 0.55, 1.55, 2.30); }
  if (!CS._joy && t >= 7.05) { CS._joy = true; cutPop('냠냠!', '배불러~', 'combo', 1.55, 1.68, 2.10); }
  if (!CS._join && t >= 11.9) { CS._join = true; cutPop('함께!', '출발', 'dodge', 0.0, 2.05, 2.40); }
  if (CS.basket) {
    const B = CS.basket;
    B.g.visible = true;
    B.g.scale.setScalar(0.62);
    B.g.position.set(-0.08,0.035,1.70);
    /* v146 (#65237): 뚜껑은 4.7s까지 바구니 위에 닫혀 있다가 → 통통 튀어 오르며 사라진다 (허연 원/황금 공 잔상 0) */
    const lidT = Math.min(1, Math.max(0, (t - 4.7) / 0.85)); const lidE = lidT * lidT * (3 - 2 * lidT);
    B.lid.visible = lidT < 1;
    B.lid.rotation.x = -1.35 * lidE;
    B.lid.position.set(0, 0.52 + 0.55 * lidE, -0.54 - 1.35 * lidE);
    B.lid.scale.setScalar(Math.max(0.001, 1 - lidE * 0.98));
    B.pl.intensity = 0.28;
    /* 황금 스파크 — 바구니 주위를 가볍게 떠다니며 반짝 (허연 원 대체) */
    if (B.sparks) for (let i = 0; i < B.sparks.length; i++) {
      const sp = B.sparks[i], a = t * 1.5 + i * 0.68, rr = 0.58 + 0.14 * Math.sin(t * 2.1 + i * 1.1);
      sp.position.set(Math.cos(a) * rr, 0.66 + 0.20 * Math.sin(t * 2.6 + i * 1.3) + (i % 3) * 0.13, Math.sin(a) * rr * 0.6);
      sp.scale.setScalar(0.30 + 0.70 * Math.max(0, Math.sin(t * 6.2 + i * 1.9)));
      sp.rotation.y = a * 1.4; sp.rotation.z = a * 0.6;
    }
    /* 비스킷이 바구니 가장자리를 넘어 통통 튀어 간식 자리(월드 0.48, 2.28)에 안착 → 고개 숙인 펫이 냠냠(축소·소멸) */
    const crumb = B.snacks[0], roll = ease(5.3,6.4);
    const fall = Math.min(1, Math.max(0,(t-5.3)/0.62));
    const bounce = Math.min(1, Math.max(0,(t-5.95)/0.30));
    crumb.position.set(0.23 + 0.673 * roll,
      0.55 + 2.0 * fall - 2.44 * fall * fall + 0.5 * bounce * (1-bounce),
      0.07 + 1.43 * roll);
    crumb.rotation.x = roll * 6;
    const _sc = eatDone ? 0 : Math.max(0.03, 1 - eatAmt * 0.97);
    crumb.scale.setScalar(_sc);
    crumb.visible = !eatDone;
    crumb.rotation.z = eatAmt > 0 && !eatDone ? Math.sin(t * 38) * 0.35 : 0;
  }
  $('#v96CutBar').style.width = (100*t/CS.total) + '%';
  CS.el.style.setProperty('--fade', String(ease(14.62,15)));
}
V96.updateCutscene=cutStep;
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
  document.getElementById('v96Cutscene')?.remove();
  const m = document.createElement('div'); m.id = 'v96Cutscene'; m.className = 'v96-cut'; m.setAttribute('aria-hidden', 'false');
  m.innerHTML =
    '<div class="cut-vignette"></div><div class="cut-flash"></div>' +
    '<div class="cut-topbar"><button type="button" class="cut-pause" id="v96CutPause" aria-pressed="false">일시정지</button><button type="button" class="cut-skip" id="v96CutSkip">건너뛰기 ▶</button></div>' +
    '<div class="cut-caption"><span id="v96CutSpeaker"></span><p id="v96CutCap" aria-live="polite"></p></div>' +
    '<div class="cut-progress"><i id="v96CutBar"></i></div>';
  document.body.appendChild(m); document.body.classList.add('cutting');
  CS.active = true; CS.t = 0; CS.beat = -1; CS.el = m; CS.done = onDone || null; CS.total=D.Cinematic.opening.duration;
  CS._ate = false; CS._joy = false; CS._join = false;
  setupProps();
  CS.timeline=D.Cinematic.create(D.Cinematic.opening,{
    shot:(b)=>{if(b>=0)setCutBeat(b);},
    caption:(c)=>{ CS.el.querySelector('.cut-caption').hidden = !c; $('#v96CutSpeaker').textContent=c?.speaker||''; $('#v96CutCap').textContent=c?.text||''; },
    finish:(reason)=>finishCutscene(reason==='skip')
  });
  $('#v96CutSkip').addEventListener('click',()=>CS.timeline.skip());
  $('#v96CutPause').addEventListener('click',()=>{const pause=CS.timeline.pause(!CS.timeline.state().paused); const btn=$('#v96CutPause');btn.textContent=pause?'계속 보기':'일시정지';btn.setAttribute('aria-pressed',String(pause));});
  CS.timeline.start();
  cutStep(0);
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
