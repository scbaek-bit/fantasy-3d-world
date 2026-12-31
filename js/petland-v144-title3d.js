/* 🌟 팡팡 펫 월드 ?v=144 — petland-v144-title3d.js
   --------------------------------------------------------------------------
   ① 진짜 Three.js 3D 입체 타이틀 로고 (#64398 · #64443 "내가 3d라고 했지?????")
      · 캔버스 글리프(금빛 그라데이션 + 흰 테두리) → 마칭 스퀘어 외곽선 → THREE.Shape(구멍 포함)
        → ExtrudeGeometry(베벨 3단 · 두께 56) = 실제 메쉬.
      · 앞면 = 금빛 캔버스 텍스처(PBR · envMap 반사), 옆면·베벨 = 남보라 메탈.
      · 한글 리본 「팡팡 펫 월드」 = 라운드 사각 압출 + 앞면 텍스처.
      · 카메라 앞(8m)에 매 프레임 앵커 → 살랑 기울기(패럴랙스)로 두께·베벨·하이라이트가
        실제 시점에 반응 · 키/림 방향광 2개 + 3D 별 12개 + 가산 글로우.
      · v143 5.4초 오프닝 타임라인과 동기화(IMPACT0 「팡!」에 팝 등장 → 글자 줄 회전 인 →
        리본 등장) · 스킵/저사양/모션 최소화에서는 정적 로고.
      · 평면 CSS 로고(#openingScr .pp-logo · title-logo.webp)는 style-v144-title-hud.css 가 숨김.
   ② 무접촉: W.updateTitle 런타임 래핑만 (petland-world.js 의 updateTitle 본문은 그대로).
   -------------------------------------------------------------------------- */
window.CPL = window.CPL || {};
(function (D) {
  'use strict';
  const W = D.W || (D.W = {});
  const T144 = D.V144Title = D.V144Title || {};
  const VERSION = '144';

  /* ---- 로고 규격 (로컬 단위 = 캔버스 px) ---- */
  const CW = 1024, CH = 248;                 /* 글자 줄 캔버스 */
  const LOGO_W = 1024, LOGO_H = 544;         /* 전체 배치(중앙 기준 ±272) */
  const LINE1 = 'PANGPANG', LINE2 = 'PET WORLD';
  const LINE1_Y = 148, LINE2_Y = -52;
  const FONT_START = 196, MAX_W = 944;
  const DEPTH = 34, BEVEL_T = 11, BEVEL_S = 6;
  const PILL_TEXT = '팡팡 펫 월드';
  const PILL_CW = 448, PILL_CH = 104, PILL_Y = -218;
  const PILL_DEPTH = 20, PILL_BT = 7, PILL_BS = 5;
  const FONT_STACK = '"Luckiest Guy","Fredoka","YGJalnan","여기어때 잘난체","Jua",sans-serif';
  const KR_STACK = '"YGJalnan","여기어때 잘난체","Jalnan","Jua",sans-serif';
  const STAR_POS = [[-0.44, 0.40], [-0.28, 0.49], [0.10, 0.50], [0.40, 0.44], [0.49, 0.20], [-0.50, 0.14], [0.47, -0.10], [-0.42, -0.36], [0.34, -0.32], [-0.12, -0.50], [0.16, 0.36], [-0.56, -0.12]];
  const STAR_COL = [0xffe066, 0xffffff, 0x8fe6ff, 0xffe066, 0xffffff, 0xffa8de];

  const state = {
    built: false, scene: null, grp: null, lines: [], pill: null, glow: null, stars: [], starMats: [],
    keyL: null, rimL: null, lucky: false, stats: null,
    time: 0, opT: 0, wasPlaying: false, enterT: 0, shown: false, lowSignaled: false
  };
  const _v = { right: null, up: null, back: null };
  let _origUpdateTitle = null;

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function easeOutCubic(t) { t = clamp01(t); return 1 - Math.pow(1 - t, 3); }
  function easeOutBack(t) { t = clamp01(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function easeInOut(t) { t = clamp01(t); return t * t * (3 - 2 * t); }
  function luckyReady() { try { return !!(document.fonts && document.fonts.check('400 40px "Luckiest Guy"')); } catch (e) { return false; } }

  /* ================================================================ A) 글리프 캔버스 → 외곽선 → Shapes */
  function drawLineCanvas(text) {
    const c = document.createElement('canvas'); c.width = CW; c.height = CH;
    const x = c.getContext('2d');
    let fs = FONT_START;
    x.font = '400 ' + fs + 'px ' + FONT_STACK;
    let tw = x.measureText(text).width;
    if (tw > MAX_W) { fs = Math.max(60, Math.floor(fs * MAX_W / tw)); x.font = '400 ' + fs + 'px ' + FONT_STACK; }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineCap = 'round';
    const cx = CW / 2, cy = CH / 2 + fs * 0.015;
    /* 1) 흰 테두리(외곽선 절반이 실루엣으로 남는다) */
    x.lineWidth = Math.max(9, fs * 0.068);
    x.strokeStyle = '#FFFFFF';
    x.strokeText(text, cx, cy);
    /* 2) 금빛 세로 그라데이션(진한 골드 → 주황) */
    const g = x.createLinearGradient(0, cy - fs * 0.46, 0, cy + fs * 0.50);
    g.addColorStop(0, '#FFD84A'); g.addColorStop(0.30, '#FFB000'); g.addColorStop(0.64, '#FF7C00'); g.addColorStop(1, '#D84200');
    x.fillStyle = g; x.fillText(text, cx, cy);
    /* 3) 윗면 광택 + 아랫면 음영 (글자 안쪽에만) */
    x.globalCompositeOperation = 'source-atop';
    const gl = x.createLinearGradient(0, cy - fs * 0.50, 0, cy - fs * 0.08);
    gl.addColorStop(0, 'rgba(255,255,255,0.30)'); gl.addColorStop(0.5, 'rgba(255,255,255,0.06)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gl; x.fillRect(0, cy - fs * 0.54, CW, fs * 0.48);
    const gs = x.createLinearGradient(0, cy + fs * 0.18, 0, cy + fs * 0.54);
    gs.addColorStop(0, 'rgba(140,38,0,0)'); gs.addColorStop(1, 'rgba(112,28,0,0.42)');
    x.fillStyle = gs; x.fillRect(0, cy + fs * 0.14, CW, fs * 0.44);
    x.globalCompositeOperation = 'source-over';
    c._fs = fs;
    return c;
  }

  /* 마칭 스퀘어(alpha 0.5 등고선) → 닫힌 폴리곤 loops */
  function traceLoops(canvas) {
    const w = canvas.width, h = canvas.height;
    const data = canvas.getContext('2d').getImageData(0, 0, w, h).data;
    const TH = 0.5;
    const val = (x, y) => (x < 0 || y < 0 || x >= w || y >= h) ? 0 : data[(y * w + x) * 4 + 3] / 255;
    const segs = [];
    const ptH = (x, y) => { const a = val(x, y), b = val(x + 1, y); const t = (TH - a) / ((b - a) || 1e-6); return [x + t, y]; };
    const ptV = (x, y) => { const a = val(x, y), b = val(x, y + 1); const t = (TH - a) / ((b - a) || 1e-6); return [x, y + t]; };
    const H = (x, y) => 'H' + x + ',' + y, V = (x, y) => 'V' + x + ',' + y;
    function add(k1, p1, k2, p2) { segs.push({ k1: k1, k2: k2, x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1] }); }
    for (let y = 0; y < h - 1; y++) {
      for (let x = 0; x < w - 1; x++) {
        const tl = val(x, y), tr = val(x + 1, y), br = val(x + 1, y + 1), bl = val(x, y + 1);
        let idx = 0; if (tl > TH) idx |= 8; if (tr > TH) idx |= 4; if (br > TH) idx |= 2; if (bl > TH) idx |= 1;
        if (idx === 0 || idx === 15) continue;
        const T = () => [H(x, y), ptH(x, y)], B = () => [H(x, y + 1), ptH(x, y + 1)];
        const L = () => [V(x, y), ptV(x, y)], R = () => [V(x + 1, y), ptV(x + 1, y)];
        switch (idx) {
          case 1: add(...L(), ...B()); break;
          case 2: add(...B(), ...R()); break;
          case 3: add(...L(), ...R()); break;
          case 4: add(...R(), ...T()); break;
          case 5: { const a = L(), b = T(), c = R(), d = B(); add(...a, ...b); add(...c, ...d); break; }
          case 6: add(...B(), ...T()); break;
          case 7: add(...L(), ...T()); break;
          case 8: add(...T(), ...L()); break;
          case 9: add(...T(), ...B()); break;
          case 10: { const a = T(), b = R(), c = B(), d = L(); add(...a, ...b); add(...c, ...d); break; }
          case 11: add(...T(), ...R()); break;
          case 12: add(...R(), ...L()); break;
          case 13: add(...R(), ...B()); break;
          case 14: add(...B(), ...L()); break;
        }
      }
    }
    /* 링크: 키 → 세그먼트 인덱스 */
    const adj = new Map();
    const link = (k, i) => { let a = adj.get(k); if (!a) { a = []; adj.set(k, a); } a.push(i); };
    segs.forEach((s, i) => { link(s.k1, i); link(s.k2, i); });
    const used = new Uint8Array(segs.length);
    const loops = [];
    for (let i = 0; i < segs.length; i++) {
      if (used[i]) continue;
      const loop = [];
      let cur = i, key = segs[i].k1;
      let guard = 0;
      while (guard++ < 400000) {
        const s = segs[cur]; used[cur] = 1;
        if (s.k1 === key) { loop.push([s.x1, s.y1]); key = s.k2; }
        else { loop.push([s.x2, s.y2]); key = s.k1; }
        const cand = adj.get(key);
        let nxt = -1;
        if (cand) for (let j = 0; j < cand.length; j++) { if (!used[cand[j]]) { nxt = cand[j]; break; } }
        if (nxt < 0) break;
        cur = nxt;
      }
      if (loop.length >= 4) loops.push(loop);
    }
    return loops;
  }
  /* Ramer–Douglas–Peucker (닫힌 폴리곤이므로 시작점에서 가장 먼 점을 기준으로 두 번) */
  function simplifyClosed(pts, eps) {
    const n = pts.length; if (n < 8) return pts;
    let far = 0, fd = -1; const p0 = pts[0];
    for (let i = 0; i < n; i++) { const d = (pts[i][0] - p0[0]) ** 2 + (pts[i][1] - p0[1]) ** 2; if (d > fd) { fd = d; far = i; } }
    const rdp = (arr, e2) => {
      const keep = new Uint8Array(arr.length); keep[0] = keep[arr.length - 1] = 1;
      const stack = [[0, arr.length - 1]];
      while (stack.length) {
        const s = stack.pop(); const a = s[0], b = s[1];
        let md = -1, mi = -1; const ax = arr[a][0], ay = arr[a][1], dx = arr[b][0] - ax, dy = arr[b][1] - ay; const len2 = dx * dx + dy * dy || 1e-9;
        for (let i = a + 1; i < b; i++) {
          const px = arr[i][0] - ax, py = arr[i][1] - ay; const t = clamp01((px * dx + py * dy) / len2);
          const ex = px - dx * t, ey = py - dy * t; const d = ex * ex + ey * ey;
          if (d > md) { md = d; mi = i; }
        }
        if (md > e2 && mi > 0) { keep[mi] = 1; stack.push([a, mi]); stack.push([mi, b]); }
      }
      const out = []; for (let i = 0; i < arr.length; i++) if (keep[i]) out.push(arr[i]); return out;
    };
    const e2 = eps * eps;
    const a1 = rdp(pts.slice(0, far + 1), e2), a2 = rdp(pts.slice(far).concat([pts[0]]), e2);
    const out = a1.slice(0, -1).concat(a2.slice(0, -1));
    return out.length >= 4 ? out : pts;
  }
  function polyArea(p) { let a = 0; for (let i = 0, n = p.length; i < n; i++) { const q = p[(i + 1) % n]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a * 0.5; }
  function pointInPoly(x, y, p) { let inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const xi = p[i][0], yi = p[i][1], xj = p[j][0], yj = p[j][1]; if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside; } return inside; }

  function shapesFromCanvas(canvas) {
    const loops = traceLoops(canvas);
    const outers = [], holes = [];
    for (const raw of loops) {
      const sp = simplifyClosed(raw, 0.85);
      /* 월드 좌표(중앙 원점 · y 위쪽)로 */
      const pts = sp.map((q) => [q[0] - CW / 2, CH / 2 - q[1]]);
      const area = polyArea(pts);
      if (Math.abs(area) < 12) continue;
      /* 이 마칭 테이블은 이미지 좌표(y 아래) 기준이라, y 를 뒤집은 월드 좌표에서 외곽선은 음수 면적(시계) · 구멍은 양수 */
      if (area < 0) outers.push({ pts: pts, area: -area, holes: [] });
      else holes.push({ pts: pts, area: area });
    }
    outers.sort((a, b) => a.area - b.area);
    for (const h of holes) {
      let host = null;
      for (const o of outers) { if (o.area > h.area && pointInPoly(h.pts[0][0], h.pts[0][1], o.pts)) { host = o; break; } }
      if (host) host.holes.push(h.pts);
    }
    const shapes = outers.map((o) => {
      const s = new THREE.Shape(o.pts.map((q) => new THREE.Vector2(q[0], q[1])));
      for (const hp of o.holes) s.holes.push(new THREE.Path(hp.map((q) => new THREE.Vector2(q[0], q[1]))));
      return s;
    });
    return { shapes: shapes, outers: outers.length, holes: holes.length, pts: outers.reduce((a, o) => a + o.pts.length, 0) };
  }

  function extrudeTextMesh(canvas, info) {
    const geo = new THREE.ExtrudeGeometry(info.shapes, { depth: DEPTH, bevelEnabled: true, bevelThickness: BEVEL_T, bevelSize: BEVEL_S, bevelSegments: 3, steps: 1, curveSegments: 1 });
    /* 앞면 UV = 캔버스 픽셀 좌표 */
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / CW + 0.5, pos.getY(i) / CH + 0.5);
    uv.needsUpdate = true;
    geo.computeVertexNormals();
    const tex = new THREE.CanvasTexture(canvas); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4; tex.needsUpdate = true;
    const cap = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.26, metalness: 0.22, envMapIntensity: 1.05, emissive: 0x2c1400, emissiveIntensity: 0.16 });
    const side = new THREE.MeshStandardMaterial({ color: 0x2b2078, roughness: 0.34, metalness: 0.45, envMapIntensity: 0.95 });
    const mesh = new THREE.Mesh(geo, [cap, side]);
    mesh.castShadow = false; mesh.receiveShadow = false;
    return mesh;
  }

  /* ================================================================ B) 한글 리본 알약 (라운드 사각 압출) */
  function roundedRectShape(w, h, r) {
    const s = new THREE.Shape(); const hw = w / 2, hh = h / 2;
    s.moveTo(-hw + r, -hh); s.lineTo(hw - r, -hh); s.absarc(hw - r, -hh + r, r, -Math.PI / 2, 0, false);
    s.lineTo(hw, hh - r); s.absarc(hw - r, hh - r, r, 0, Math.PI / 2, false);
    s.lineTo(-hw + r, hh); s.absarc(-hw + r, hh - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(-hw, -hh + r); s.absarc(-hw + r, -hh + r, r, Math.PI, Math.PI * 1.5, false);
    return s;
  }
  function buildPillMesh() {
    const c = document.createElement('canvas'); c.width = PILL_CW; c.height = PILL_CH;
    const x = c.getContext('2d');
    const rr = (x0, y0, w, h, r) => { x.beginPath(); x.moveTo(x0 + r, y0); x.arcTo(x0 + w, y0, x0 + w, y0 + h, r); x.arcTo(x0 + w, y0 + h, x0, y0 + h, r); x.arcTo(x0, y0 + h, x0, y0, r); x.arcTo(x0, y0, x0 + w, y0, r); x.closePath(); };
    rr(4, 4, PILL_CW - 8, PILL_CH - 8, 48);
    const bg = x.createLinearGradient(0, 4, 0, PILL_CH - 4);
    bg.addColorStop(0, '#4A63DA'); bg.addColorStop(0.52, '#2E3D9C'); bg.addColorStop(1, '#131B4A');
    x.fillStyle = bg; x.fill();
    /* 윗면 광택 */
    x.save(); rr(4, 4, PILL_CW - 8, PILL_CH - 8, 48); x.clip();
    const gl = x.createLinearGradient(0, 6, 0, 44); gl.addColorStop(0, 'rgba(255,255,255,0.42)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gl; rr(16, 9, PILL_CW - 32, 38, 20); x.fill(); x.restore();
    /* 글자 */
    x.font = '400 56px ' + KR_STACK; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineJoin = 'round'; x.lineWidth = 8; x.strokeStyle = '#101538';
    x.strokeText(PILL_TEXT, PILL_CW / 2, PILL_CH / 2 + 3);
    x.fillStyle = '#FFFFFF'; x.fillText(PILL_TEXT, PILL_CW / 2, PILL_CH / 2 + 3);

    const w = PILL_CW - 12, h = PILL_CH - 12, r = 46;
    const shape = roundedRectShape(w, h, r);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: PILL_DEPTH, bevelEnabled: true, bevelThickness: PILL_BT, bevelSize: PILL_BS, bevelSegments: 2, steps: 1, curveSegments: 8 });
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / PILL_CW + 0.5, pos.getY(i) / PILL_CH + 0.5);
    uv.needsUpdate = true; geo.computeVertexNormals();
    const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding; tex.anisotropy = 4; tex.needsUpdate = true;
    const cap = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.12, envMapIntensity: 0.8, emissive: 0x0c1240, emissiveIntensity: 0.25 });
    const side = new THREE.MeshStandardMaterial({ color: 0x141a4c, roughness: 0.38, metalness: 0.35, envMapIntensity: 0.8 });
    return new THREE.Mesh(geo, [cap, side]);
  }

  /* ================================================================ C) 별 · 글로우 · 조명 */
  function starGeometry() {
    const s = new THREE.Shape(); const R = 30, r = 9.5;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 - Math.PI / 2; const rr = i % 2 ? r : R; const px = Math.cos(a) * rr, py = Math.sin(a) * rr; if (i === 0) s.moveTo(px, py); else s.lineTo(px, py); }
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 7, bevelEnabled: true, bevelThickness: 2.5, bevelSize: 2, bevelSegments: 1, steps: 1 });
  }
  function glowTexture() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 128;
    const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,244,200,0.95)'); g.addColorStop(0.35, 'rgba(255,214,110,0.42)'); g.addColorStop(1, 'rgba(255,200,80,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }

  /* ================================================================ D) 빌드 */
  function disposeGroup(grp) {
    if (!grp) return;
    try {
      grp.traverse((o) => {
        if (o.geometry) { try { o.geometry.dispose(); } catch (e) {} }
        if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => { try { if (m.map) m.map.dispose(); m.dispose(); } catch (e) {} }); }
      });
      if (grp.parent) grp.parent.remove(grp);
    } catch (e) {}
  }
  function build() {
    const T = W.title; if (!T || !T.scene || !window.THREE) return false;
    if (state.grp) disposeGroup(state.grp);
    const sc = T.scene;
    state.scene = sc; state.lucky = luckyReady();
    /* 로고 전용 씬 — 로고 조명(키·림·반구)이 광장·분수대에 새지 않도록 완전히 분리(타이틀 패스 뒤에 깊이만 지우고 얹는다) */
    const ls = new THREE.Scene(); ls.name = 'v144-title3d-scene';
    if (W.envTex) ls.environment = W.envTex;
    state.scene2 = ls;
    const grp = new THREE.Group(); grp.name = 'v144-title3d'; grp.visible = false;
    ls.add(grp);
    const stats = { outers: 0, holes: 0, pts: 0, tris: 0, lines: [] };
    function addLine(text, y) {
      const canvas = drawLineCanvas(text);
      const info = shapesFromCanvas(canvas);
      stats.outers += info.outers; stats.holes += info.holes; stats.pts += info.pts;
      const mesh = extrudeTextMesh(canvas, info);
      mesh.position.set(0, y, 0);
      grp.add(mesh);
      try { stats.tris += mesh.geometry.index ? mesh.geometry.index.count / 3 : mesh.geometry.attributes.position.count / 3; } catch (e) {}
      stats.lines.push({ t: text, outers: info.outers, holes: info.holes, pts: info.pts, verts: mesh.geometry.attributes.position.count, fs: canvas._fs || 0 });
      return mesh;
    }
    const l1 = addLine(LINE1, LINE1_Y), l2 = addLine(LINE2, LINE2_Y);
    const pill = buildPillMesh(); pill.position.set(0, PILL_Y, 0); grp.add(pill);
    /* 가산 글로우 (글자 뒤) */
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffe9a8, transparent: true, opacity: 0.34, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
    glow.position.set(0, -30, -120); glow.scale.set(1500, 820, 1); glow.renderOrder = -1; grp.add(glow);
    /* 3D 별 12개 */
    const sgeo = starGeometry(); const starMats = []; const stars = [];
    for (let i = 0; i < 6; i++) starMats.push(new THREE.MeshStandardMaterial({ color: STAR_COL[i], emissive: STAR_COL[i], emissiveIntensity: 0.55, roughness: 0.3, metalness: 0.25 }));
    for (let i = 0; i < STAR_POS.length; i++) {
      const m = new THREE.Mesh(sgeo, starMats[i % starMats.length]);
      const base = 0.85 + ((i * 37) % 5) * 0.16;
      m.userData = { px: STAR_POS[i][0] * LOGO_W, py: STAR_POS[i][1] * LOGO_H, z: i % 3 === 0 ? -70 : 90, base: base, sp: 0.7 + (i % 4) * 0.35, ph: i * 1.37 };
      m.position.set(m.userData.px, m.userData.py, m.userData.z); m.scale.setScalar(base); m.rotation.z = i * 0.7;
      grp.add(m); stars.push(m);
    }
    /* 로고 전용 조명 (로고 씬 안 · 월드 고정 방향 → 그룹이 기울면 N·L·스페큘러가 변한다) */
    let keyL = null, rimL = null;
    try {
      ls.add(new THREE.HemisphereLight(0xfff8ec, 0x3a4a86, 0.55));
      keyL = new THREE.DirectionalLight(0xfff4dc, 1.55); keyL.target = new THREE.Object3D(); ls.add(keyL); ls.add(keyL.target);
      rimL = new THREE.DirectionalLight(0x8fd0ff, 1.15); rimL.target = new THREE.Object3D(); ls.add(rimL); ls.add(rimL.target);
      const fill = new THREE.DirectionalLight(0xffb866, 0.38); fill.position.set(0, -0.6, 0.8); fill.target = new THREE.Object3D(); ls.add(fill); ls.add(fill.target);
    } catch (e) {}
    state.grp = grp; state.lines = [l1, l2]; state.pill = pill; state.glow = glow; state.stars = stars; state.starMats = starMats;
    state.keyL = keyL; state.rimL = rimL; state.stats = stats; state.built = true; state.enterT = 0; state.shown = false;
    return true;
  }

  /* 타이틀 메인 패스 직후, 깊이만 지우고 로고 전용 씬을 얹는다(배경·하늘은 메인 패스 것 유지) */
  function wrapRender(renderer) {
    if (!renderer || renderer.__v144w) return;
    const orig = renderer.render.bind(renderer);
    renderer.render = function (scene, cam) {
      orig(scene, cam);
      try {
        if (state.scene2 && state.grp && state.grp.visible && W.title && scene === W.title.scene) {
          const prevAuto = renderer.autoClear;
          renderer.autoClear = false;
          renderer.clearDepth();
          orig(state.scene2, cam);
          renderer.autoClear = prevAuto;
        }
      } catch (e) {}
    };
    renderer.__v144w = 1;
  }

  /* ================================================================ E) 프레임 갱신 */
  function resetPose() {
    const g = state.grp; if (!g) return;
    if (state.lines[0]) { state.lines[0].rotation.set(0, 0, 0); state.lines[0].position.y = LINE1_Y; }
    if (state.lines[1]) { state.lines[1].rotation.set(0, 0, 0); state.lines[1].position.y = LINE2_Y; }
    if (state.pill) { state.pill.scale.set(1, 1, 1); state.pill.position.y = PILL_Y; }
  }
  function update(dt) {
    const T = W.title; if (!T || !T.scene || !T.cam) return;
    if (!state.built || state.scene !== T.scene) { if (!build()) return; }
    if (W.renderer) wrapRender(W.renderer);
    const grp = state.grp, cam = T.cam;
    const ts = document.getElementById('titleScr');
    const app = D.app || {};
    const cut = !!(D.V96 && D.V96.cut && D.V96.cut.active);
    const show = !!(app.mode === 'title' && D.Front && D.Front.state === 'title' && ts && !ts.inert && !ts.classList.contains('done') && ts.getAttribute('aria-hidden') !== 'true' && !cut);
    if (!show) { if (grp.visible) grp.visible = false; state.shown = false; state.wasPlaying = false; return; }
    if (!state.shown) { state.shown = true; state.enterT = 0; state.wasPlaying = false; }
    state.time += dt; state.enterT += dt;

    /* v143 오프닝 타임라인 동기화 */
    const op = D.V143 && D.V143.opening;
    const playing = !!(op && op.playing);
    const TL = (op && op.TL) || { IMPACT0: 2200, IMPACT1: 2450, LOGO0: 2450, STEP: 55, BOUNCE: 420, SUB0: 3820, END: 5400 };
    const low = playing && !!op.mode;
    /* 오프닝 타임라인(Web Animations · 벽시계)과 같은 시계를 쓴다 — dt 누적이면 저사양에서 어긋난다 */
    if (playing) { const nowMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); if (!state.wasPlaying) { state.wasPlaying = true; state.opStart = nowMs; state.opT = 0; } state.opT = Math.max(0, (nowMs - state.opStart) / 1000); }
    else if (state.wasPlaying) { state.wasPlaying = false; }
    const intro = playing && !low;
    const opT = state.opT, t = state.time, time = state.enterT;

    let pop = 1, visible = true;
    resetPose();
    if (intro) {
      visible = opT >= TL.IMPACT0 - 30;
      const p = clamp01((opT - TL.IMPACT0) / 280);
      pop = 0.25 + 0.75 * easeOutBack(p);
      const a1 = clamp01((opT - TL.IMPACT0) / 460), e1 = easeOutBack(a1);
      const a2 = clamp01((opT - (TL.IMPACT0 + 110)) / 460), e2 = easeOutBack(a2);
      if (state.lines[0]) { state.lines[0].rotation.x = -1.15 * (1 - e1); state.lines[0].position.y = LINE1_Y + 34 * (1 - e1); }
      if (state.lines[1]) { state.lines[1].rotation.x = -1.15 * (1 - e2); state.lines[1].position.y = LINE2_Y + 34 * (1 - e2); }
      const ap = clamp01((opT - TL.SUB0) / 320); const ep = easeOutBack(ap);
      if (state.pill) { state.pill.scale.set(0.4 + 0.6 * clamp01(ep), Math.max(0.02, ep), 1); state.pill.position.y = PILL_Y - 14 * (1 - easeOutCubic(ap)); }
    } else if (low) {
      pop = 1; /* 저사양·모션 최소화: 정적 로고 */
    } else {
      /* 대기: 첫 등장 팝 + 잔잔한 숨쉬기 */
      pop = 0.9 + 0.1 * easeOutBack(clamp01(time / 360));
    }
    grp.visible = visible;
    if (!visible) return;

    /* 카메라 앵커(8m 앞) · 화면 비율에 맞춘 크기 */
    cam.updateMatrixWorld();
    const e = cam.matrixWorld.elements;
    if (!_v.right) { _v.right = new THREE.Vector3(); _v.up = new THREE.Vector3(); _v.back = new THREE.Vector3(); }
    _v.right.set(e[0], e[1], e[2]); _v.up.set(e[4], e[5], e[6]); _v.back.set(e[8], e[9], e[10]);
    const fov = (cam.fov * Math.PI) / 180;
    const D0 = 8.0;
    const Hh = 2 * D0 * Math.tan(fov / 2), Ww = Hh * cam.aspect;
    const port = cam.aspect < 0.8;
    const widthFrac = port ? 0.86 : 0.36;
    const ndcX = port ? 0 : -0.50, ndcY = port ? 0.505 : 0.36;
    const s = (Ww * widthFrac) / LOGO_W;
    grp.position.copy(cam.position).addScaledVector(_v.back, -D0).addScaledVector(_v.right, ndcX * Ww / 2).addScaledVector(_v.up, ndcY * Hh / 2);
    grp.quaternion.copy(cam.quaternion);
    /* 살랑 기울기(패럴랙스) — 두께·베벨·스페큘러 하이라이트가 실제 시점에 반응 */
    const idleK = intro ? 0.35 : 1;
    const swayY = (Math.sin(t * 0.92) * 0.22 + Math.sin(t * 0.37 + 1.1) * 0.05) * idleK;
    const swayX = Math.sin(t * 0.71 + 0.5) * 0.075 * idleK + (intro ? -0.18 * (1 - clamp01((opT - TL.IMPACT0) / 620)) : 0);
    const tiltZ = Math.sin(t * 0.53 + 0.3) * 0.028 * idleK;
    const bob = (Math.sin(t * 1.35) * 0.055 + Math.sin(t * 0.6 + 0.8) * 0.03) * idleK;
    grp.rotateZ(tiltZ); grp.rotateY(swayY); grp.rotateX(swayX);
    grp.position.addScaledVector(_v.up, bob);
    grp.scale.setScalar(s * pop);

    /* 별: 등장 페이즈 이후 반짝이며 회전 · 인트로에선 IMPACT0 부터 튀어나온다 */
    const starGate = intro ? clamp01((opT - TL.IMPACT0 - 90) / 500) : clamp01((time - 160) / 420);
    for (let i = 0; i < state.stars.length; i++) {
      const m = state.stars[i], u = m.userData;
      const g = clamp01(starGate * 1.4 - (i % 4) * 0.08);
      const tw = 0.72 + 0.28 * Math.sin(t * 2.6 * u.sp + u.ph);
      const sc = u.base * (0.4 + 0.6 * g) * tw;
      m.scale.setScalar(Math.max(0.001, sc));
      m.rotation.z = t * (0.9 * u.sp + 0.3) + u.ph;
      m.position.set(u.px + Math.sin(t * 0.8 + u.ph) * 16, u.py + Math.sin(t * 1.25 + u.ph * 1.7) * 12, u.z);
      m.visible = g > 0.02;
    }
    if (state.glow) state.glow.material.opacity = (0.30 + 0.08 * Math.sin(t * 1.7)) * (intro ? clamp01((opT - TL.IMPACT0) / 300) : 1);

    /* 로고 전용 조명 (월드 고정 방향 — 그룹이 기울면 N·L·스페큘러가 변한다) */
    try {
      if (state.keyL) {
        state.keyL.target.position.copy(grp.position); state.keyL.target.updateMatrixWorld();
        state.keyL.position.copy(grp.position).addScaledVector(_v.right, 520 * s).addScaledVector(_v.up, 760 * s).addScaledVector(_v.back, 920 * s);
      }
      if (state.rimL) {
        state.rimL.target.position.copy(grp.position); state.rimL.target.updateMatrixWorld();
        state.rimL.position.copy(grp.position).addScaledVector(_v.right, -720 * s).addScaledVector(_v.up, 220 * s).addScaledVector(_v.back, 460 * s);
      }
    } catch (e2) {}
  }

  /* ================================================================ F) 훅 설치 · 폰트 재빌드 */
  function hook() {
    if (typeof W.updateField === 'function' && !W.updateField._v144) {
      const uf = W.updateField;
      const wf = function () { try { if (state.grp && state.grp.visible) { state.grp.visible = false; state.shown = false; } } catch (e) {} return uf.apply(this, arguments); };
      wf._v144 = 1; W.updateField = wf;
    }
    if (typeof W.updateTitle !== 'function') return false;
    if (W.updateTitle._v144) return true;
    _origUpdateTitle = W.updateTitle;
    const wrapped = function (dt) {
      const r = _origUpdateTitle.apply(this, arguments);
      try { update(Math.min(0.06, dt || 0.016)); } catch (e) { try { console.warn('[v144 title3d]', e); } catch (er) {} }
      return r;
    };
    wrapped._v144 = 1;
    W.updateTitle = wrapped;
    return true;
  }
  function fontRecheck() {
    if (!state.built) return;
    if (state.lucky) return;
    if (luckyReady()) { try { build(); } catch (e) {} }
  }
  function init() {
    if (!hook()) { let n = 0; const iv = setInterval(function () { if (hook() || ++n > 200) clearInterval(iv); }, 60); }
    [300, 900, 1800, 3200].forEach(function (ms) { try { setTimeout(fontRecheck, ms); } catch (e) {} });
    try { if (document.fonts && document.fonts.load) { document.fonts.load('400 120px "Luckiest Guy"').then(function () { setTimeout(fontRecheck, 60); }).catch(function () {}); } } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  T144.VERSION = VERSION;
  T144.LAYOUT = { W: LOGO_W, H: LOGO_H, depth: DEPTH + 2 * BEVEL_T, text1: LINE1, text2: LINE2, pill: PILL_TEXT };
  T144.rebuild = function () { try { return build(); } catch (e) { return false; } };
  T144.debugLine = function (text) {
    const c = drawLineCanvas(text); const loops = traceLoops(c); const info = shapesFromCanvas(c);
    const g = new THREE.ExtrudeGeometry(info.shapes, { depth: DEPTH, bevelEnabled: true, bevelThickness: BEVEL_T, bevelSize: BEVEL_S, bevelSegments: 3, steps: 1, curveSegments: 1 });
    return { text: text, loops: loops.length, loopLens: loops.slice(0, 24).map(function (l) { return l.length; }), shapes: info.shapes.length, outers: info.outers, holes: info.holes, pts: info.pts, verts: g.attributes.position.count, dataURL: c.toDataURL('image/png') };
  };
  T144.info = function () {
    const g = state.grp;
    let visible = false, wx = null; try { visible = !!(g && g.visible); wx = g ? [g.position.x, g.position.y, g.position.z].map(function (v) { return +v.toFixed(2); }) : null; } catch (e) {}
    let camDist = null; try { if (g && W.title && W.title.cam) camDist = +g.position.distanceTo(W.title.cam.position).toFixed(2); } catch (e) {}
    return { version: VERSION, built: state.built, lucky: state.lucky, visible: visible, stats: state.stats, thickness: DEPTH + 2 * BEVEL_T, pos: wx, camDist: camDist, opT: +state.opT.toFixed(2), wasPlaying: state.wasPlaying };
  };
})(window.CPL);
