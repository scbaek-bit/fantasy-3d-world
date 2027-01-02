/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v11.0 — ?v=117
   petland-v110.js — 본게임 도감 공룡 6종 마감
   ① 도감 30/30 펫 탭에서 공룡 6종 탭 → 실제 GLB 를 도는 3D 회전 미리보기(드래그 회전 · idle 모션) + 설명 + 획득처(던전·설원·알) 카드 깔끔 표시
   ② 공룡 카드 탭 시 상세 카드로 자동 스크롤(긴 10행 그리드 아래에 묻히지 않게)
   ③ 도감을 닫으면 미리보기 WebGL 컨텍스트·지오메트리·재질을 즉시 정리(누수 0)
   ※ petland-data.js · petland-v96-codex.js 무접촉 — UI.renderCodex / UI.openCodex / UI.codexClick 래퍼만 사용
*/
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, THREE = window.THREE;
const $ = (s) => document.querySelector(s);

/* 공룡 6종 설명 + 획득처 (던전 · 설원 · 알) */
const DINO_INFO = {
  velociraptor:    { desc: '눈보라 속을 가르며 달려드는 사냥꾼! 빠른 발로 적의 빈틈을 노려요.',
                     acq: { dungeon: '첫 보스 격파 후 주변 야생', snow: '서리 설원 야생 스폰', egg: '신비한 펫 알' } },
  triceratops:     { desc: '세 뿔로 정면을 밀어붙이는 든든한 탱커! 느리지만 아주 단단해요.',
                     acq: { dungeon: '첫 보스 격파 후 주변 야생', snow: '서리 설원 야생 스폰', egg: '신비한 펫 알' } },
  stegosaurus:     { desc: '등판 골판으로 공격을 견디는 수호자! 팀의 앞줄을 묵묵히 지켜요.',
                     acq: { dungeon: '첫 보스 격파 후 주변 야생', snow: '서리 설원 야생 스폰', egg: '신비한 펫 알' } },
  parasaurolophus: { desc: '긴 볏에서 울려 퍼지는 노랫소리로 친구를 돕는 서포터!',
                     acq: { dungeon: '첫 보스 격파 후 주변 야생', snow: '서리 설원 야생 스폰', egg: '신비한 펫 알' } },
  trex:            { desc: '설원 수호자를 이기면 만나는 공룡의 왕! 압도적인 화력의 전설 탱커.',
                     acq: { dungeon: '던전 보스 보상', snow: '설원 수호자 격파', egg: '신비한 펫 알' } },
  apatosaurus:     { desc: '하늘처럼 거대한 목을 가진 온순한 전설! 오래 버티며 팀을 지켜요.',
                     acq: { dungeon: '던전 보스 보상', snow: '설원 수호자 격파', egg: '신비한 펫 알' } }
};
function infoHtml(k){
  const inf = DINO_INFO[k]; if (!inf) return '';
  const a = inf.acq;
  return '<div class="cd-dino" data-dino="' + k + '">' +
    '<div class="cd-dino-desc">' + inf.desc + '</div>' +
    '<div class="cd-dino-acq">' +
      '<span class="cd-aq"><b>던전</b><em>' + a.dungeon + '</em></span>' +
      '<span class="cd-aq"><b>설원</b><em>' + a.snow + '</em></span>' +
      '<span class="cd-aq"><b>알</b><em>' + a.egg + '</em></span>' +
    '</div>' +
  '</div>';
}

/* ================================================================ 3D 회전 미리보기 리그 (도감 열림 동안만) */
const PREV_SIZE = 104;
let rig = null;

function disposePet(){
  if (!rig || !rig.pet) return;
  const pet = rig.pet;
  try { rig.scene.remove(pet.group); } catch (e) {}
  try { if (pet.mats) pet.mats.forEach(mm => { try { mm.dispose(); } catch (e) {} }); } catch (e) {}
  try { if (typeof pet.dispose === 'function') pet.dispose(); } catch (e) {}
  rig.pet = null; rig.key = null;
}

function ensureRig(){
  if (rig) return rig;
  if (!THREE || !W || typeof W.makePet !== 'function') return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.className = 'cd-pet3d-canvas';
    /* v172 병렬 5 (#71271): 모바일 antialias OFF(MSAA 백버퍼 절감) */
    const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !(W && W.isMobile), alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(PREV_SIZE, PREV_SIZE, false);
    try { renderer.outputEncoding = THREE.sRGBEncoding; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08; } catch (e) {}
    const scene = new THREE.Scene();
    try { if (W.envTex) scene.environment = W.envTex; } catch (e) {}
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9fd0a8, 0.95));
    const dir = new THREE.DirectionalLight(0xfff2d8, 1.25); dir.position.set(2.5, 4, 3.5); scene.add(dir);
    const rim = new THREE.DirectionalLight(0x9fd8ff, 0.5); rim.position.set(-3, 2, -3); scene.add(rim);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.05, 40);
    rig = { canvas: canvas, renderer: renderer, scene: scene, cam: cam, pet: null, key: null, raf: 0, last: 0, rot: -0.55, dragging: false, lastX: 0, holdUntil: 0, visible: false, frames: 0 };

    canvas.addEventListener('pointerdown', function (e) {
      if (!rig) return; rig.dragging = true; rig.lastX = e.clientX; try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!rig || !rig.dragging) return; const dx = e.clientX - rig.lastX; rig.lastX = e.clientX;
      rig.rot += dx * 0.016; rig.holdUntil = performance.now() + 1100;
    });
    const endDrag = function () { if (rig) { rig.dragging = false; rig.holdUntil = performance.now() + 700; } };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    return rig;
  } catch (e) { rig = null; return null; }
}

function swapPet(key){
  const r = rig; if (!r) return false;
  if (r.pet && r.key === key) return true;
  disposePet();
  const pet = W.makePet(key, { height: 1.0, rarityScale: 1, shadow: false });
  if (!pet) return false;
  pet.group.rotation.set(0, 0, 0);
  r.scene.add(pet.group);
  /* 몸통 중심을 원점으로 옮겨 제자리 회전(긴 공룡도 화면 밖으로 안 나감) + 꼬리·머리까지 프레임에 꽉 차게
     v110: W.makePet 이 실측한 실제 본 포즈 경계(pet.bounds) 사용(bind Box3 는 공룡에게 2~20× 틀림) */
  const b = pet.bounds || { w: 1, h: 1, d: 1, cx: 0, cz: 0, minY: 0 };
  const cx = b.cx, cz = b.cz, cy = b.minY + b.h * 0.55;
  pet.group.position.x -= cx; pet.group.position.z -= cz;
  /* idle 모션에 목을 들거나 한번 튀는 동작(+30~40%)이 있어 넉넉히 — 어떤 프레임에도 안 잘리게 */
  const radius = Math.max(b.w, b.d, b.h * 1.2) * 0.5 * 1.06;
  const dist = radius / Math.sin((30 * Math.PI / 180) / 2);
  r.cam.position.set(0, cy + b.h * 0.06, dist); r.cam.lookAt(0, cy, 0);
  r.cam.near = Math.max(0.05, dist - radius * 3); r.cam.far = dist + radius * 4; r.cam.updateProjectionMatrix();
  r.pet = pet; r.key = key; r.frames = 0;
  return true;
}

function loop(now){
  if (!rig) return;
  rig.raf = requestAnimationFrame(loop);
  if (typeof document !== 'undefined' && document.hidden) return;   /* v172 병렬 5: 백그라운드 탭 렌더 0 */
  const dt = Math.min(0.05, (now - (rig.last || now)) / 1000); rig.last = now;
  if (!rig.visible || !rig.pet) return;
  if (!rig.dragging && now > rig.holdUntil) rig.rot += dt * 0.85;
  rig.pet.group.rotation.y = rig.rot;
  try { rig.pet.mixer && rig.pet.mixer.update(dt); } catch (e) {}
  try { rig.renderer.render(rig.scene, rig.cam); rig.frames++; } catch (e) {}
}

function hideRig(){
  if (!rig) return;
  rig.visible = false;
  try { if (rig.canvas.parentNode) rig.canvas.parentNode.removeChild(rig.canvas); } catch (e) {}
}

function teardownRig(){
  if (!rig) return;
  hideRig();
  try { cancelAnimationFrame(rig.raf); } catch (e) {}
  rig.raf = 0;
  disposePet();
  try { rig.renderer.dispose(); } catch (e) {}
  try { rig.renderer.forceContextLoss(); } catch (e) {}
  rig = null;
}

/* ================================================================ 도감 렌더 후처리 */
function codexOpen(){
  const m = $('#codexModal'); return !!(m && m.classList.contains('open'));
}
function scrollDetailIntoView(){
  try {
    const det = $('#codexDetail'); if (!det) return;
    const body = $('#codexModal .codex-body');
    if (body && det.scrollIntoView) { det.scrollIntoView({ block: 'start' }); }
    else if (body) body.scrollTop = det.offsetTop;
  } catch (e) {}
}

function setupDinoDetail(){
  if (!codexOpen() || (UI.codexTab || 'pets') !== 'pets') { hideRig(); return; }
  const key = UI.codexSel; const inf = DINO_INFO[key];
  if (!inf) { hideRig(); return; }
  const det = $('#codexDetail'); if (!det) { hideRig(); return; }
  const hero = det.querySelector('.cd-hero'); if (!hero) { hideRig(); return; }
  try { det.querySelectorAll('.cd-dino').forEach(n => { if (n.parentNode) n.parentNode.removeChild(n); }); } catch (e) {}
  const locked = hero.classList.contains('locked');
  if (!locked) {
    const r = ensureRig();
    if (r && swapPet(key)) {
      const host = document.createElement('div'); host.className = 'cd-pet3d';
      host.appendChild(r.canvas);
      const img = hero.querySelector('img');
      if (img && img.parentNode === hero) hero.replaceChild(host, img); else hero.insertBefore(host, hero.firstChild);
      try { r.renderer.setSize(PREV_SIZE, PREV_SIZE, false); } catch (e) {}
      r.visible = true;
      if (!r.raf) { r.last = 0; r.raf = requestAnimationFrame(loop); }
    }
  } else { hideRig(); }
  try { hero.insertAdjacentHTML('afterend', infoHtml(key)); } catch (e) {}
}

const _renderCodex = UI.renderCodex;
UI.renderCodex = function(){
  const ret = _renderCodex.apply(this, arguments);
  try { setupDinoDetail(); } catch (e) {}
  return ret;
};
const _closeCodex = UI.closeCodex;
UI.closeCodex = function(){
  try { teardownRig(); } catch (e) {}
  return _closeCodex.apply(this, arguments);
};
const _openCodex = UI.openCodex;
UI.openCodex = function(sel){
  const ret = _openCodex.apply(this, arguments);
  try { setupDinoDetail(); } catch (e) {}
  if (sel && DINO_INFO[sel]) { setTimeout(scrollDetailIntoView, 60); }
  return ret;
};
const _codexClick = UI.codexClick;
UI.codexClick = function(key){
  const ret = _codexClick.apply(this, arguments);
  if (DINO_INFO[key]) { setTimeout(scrollDetailIntoView, 0); }
  return ret;
};

/* 도감이 다른 경로(뒤로가기·모달 닫기)로 닫혀도 미리보기 리그를 즉시 정리 */
try {
  const m = $('#codexModal');
  if (m && window.MutationObserver) {
    const mo = new MutationObserver(function(){ try { if (!m.classList.contains('open')) teardownRig(); } catch (e) {} });
    mo.observe(m, { attributes: true, attributeFilter: ['class'] });
  }
} catch (e) {}
window.addEventListener('pagehide', function(){ try { teardownRig(); } catch (e) {} });

/* ================================================================ 공개 디버그/테스트 훅 */
window.CPL_V110 = {
  dino: DINO_INFO,
  preview(){
    try {
      return { active: !!(rig && rig.visible && rig.pet), key: rig ? rig.key : null, mounted: !!(rig && rig.canvas && rig.canvas.parentNode),
        frames: rig ? rig.frames : 0, tris: rig ? (rig.renderer.info.render.triangles || 0) : 0, rot: rig ? +(rig.rot || 0).toFixed(2) : 0,
        camPos: rig && rig.cam ? rig.cam.position.toArray().map(function(n){ return +n.toFixed(2); }) : null, camNear: rig && rig.cam ? +rig.cam.near.toFixed(2) : null, camFar: rig && rig.cam ? +rig.cam.far.toFixed(2) : null, camAspect: rig && rig.cam ? +rig.cam.aspect.toFixed(2) : null,
        drawBuf: rig && rig.renderer ? [rig.renderer.domElement.width, rig.renderer.domElement.height] : null,
        viewport: (function(){ try { if (!rig) return null; var v4 = new THREE.Vector4(); rig.renderer.getViewport(v4); return [v4.x, v4.y, v4.z, v4.w]; } catch (e) { return String(e); } })(), pr: rig ? rig.renderer.getPixelRatio() : null,
        canvas: rig && rig.canvas ? { w: rig.canvas.width, h: rig.canvas.height, cls: rig.canvas.className } : null };
    } catch (e) { return { err: String(e) }; }
  },
  dinoDetail(){ const det = $('#codexDetail'); return det ? { text: det.textContent.replace(/\s+/g, ' ').trim().slice(0, 400), aq: Array.from(det.querySelectorAll('.cd-aq')).map(n => n.textContent.replace(/\s+/g, ' ').trim()), hasPreview: !!det.querySelector('.cd-pet3d canvas'), desc: (det.querySelector('.cd-dino-desc') || {}).textContent || '' } : null; },
  teardown(){ teardownRig(); },
  snap(){ try { if (!rig || !rig.pet) return null; rig.renderer.render(rig.scene, rig.cam); return rig.canvas.toDataURL('image/png'); } catch (e) { return 'err:' + e; } },
  ndc(){ try { if (!rig || !rig.pet) return null; const out = {}; [[0, 0, 0], [0, 0.5, 0], [0, 1, 0], [1, 0.5, 0], [-1, 0.5, 0], [0, 0.5, 1], [0, 0.5, -1]].forEach(function (p) { const v = new THREE.Vector3(p[0], p[1], p[2]).project(rig.cam); out[p.join(',')] = [+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(2)]; }); return out; } catch (e) { return String(e); } },
  scrollDetail(){ scrollDetailIntoView(); }
};
setTimeout(function(){ try { if (window.FANTASY && window.FANTASY.api) Object.assign(window.FANTASY.api, window.CPL_V110); } catch (e) {} }, 0);

})(window.CPL);
