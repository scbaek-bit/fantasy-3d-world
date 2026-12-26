/* 🖼️ 보물 쿡! v7 — 실제 아이템 썸네일 (캔버스 2D 렌더 → 128px PNG data-URL, 모든 아이템 id 1:1 매칭) */
window.V7Icons = (function(){
  'use strict';
  const cache = {};
  const PAL = {
    bg1: '#1b2536', bg2: '#0d141f', gold: '#ffd45e', goldD: '#c9922a', steel: '#d7e0ee', steelD: '#7f8da6',
    wood: '#a06a35', woodD: '#6b4424', red: '#e0433c', blue: '#4aa3ff', green: '#58b356', purple: '#9160e8',
    pink: '#ff7fa6', orange: '#ff9a2e', cyan: '#7fe6ff', white: '#f4f1e6', dark: '#222a38', leaf: '#3f8f3a'
  };
  function rr(x, a, b, w, h, r){ x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function lg(x, x0, y0, x1, y1, c0, c1){ const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, c0); g.addColorStop(1, c1); return g; }
  function blade(x, c0, c1, len, w){
    x.save(); x.translate(32, 32); x.rotate(-Math.PI / 4);
    x.fillStyle = lg(x, -w / 2, 0, w / 2, -len, c0, c1);
    x.beginPath(); x.moveTo(0, -len); x.lineTo(w * 0.75, -len * 0.68); x.lineTo(w * 0.55, 4); x.lineTo(-w * 0.55, 4); x.lineTo(-w * 0.75, -len * 0.68); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.65)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(0, -len + 3); x.lineTo(0, 0); x.stroke();
    x.fillStyle = PAL.goldD; rr(x, -w * 1.35, 3, w * 2.7, 5, 2); x.fill();
    x.fillStyle = lg(x, -3, 8, 3, 20, PAL.wood, PAL.woodD); rr(x, -3.2, 7, 6.4, 15, 2.5); x.fill();
    x.fillStyle = PAL.gold; x.beginPath(); x.arc(0, 23, 3.2, 0, 7); x.fill();
    x.restore();
  }
  function axe(x){ x.save(); x.translate(32, 32); x.rotate(Math.PI / 4); x.strokeStyle = lg(x, -3, 0, 3, 26, PAL.wood, PAL.woodD); x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, 24); x.lineTo(0, -14); x.stroke(); x.fillStyle = lg(x, 0, -22, 18, -18, PAL.steel, PAL.steelD); x.beginPath(); x.moveTo(2, -20); x.quadraticCurveTo(20, -24, 18, -6); x.quadraticCurveTo(9, -9, 2, -8); x.closePath(); x.fill(); x.beginPath(); x.moveTo(-2, -20); x.quadraticCurveTo(-15, -22, -13, -8); x.quadraticCurveTo(-7, -10, -2, -9); x.closePath(); x.fill(); x.restore(); }
  function shield(x, c0, c1, boss){
    x.fillStyle = lg(x, 12, 8, 52, 56, c0, c1);
    x.beginPath(); x.moveTo(32, 6); x.quadraticCurveTo(48, 12, 52, 13); x.lineTo(52, 32); x.quadraticCurveTo(50, 48, 32, 58); x.quadraticCurveTo(14, 48, 12, 32); x.lineTo(12, 13); x.quadraticCurveTo(16, 12, 32, 6); x.closePath(); x.fill();
    x.strokeStyle = PAL.gold; x.lineWidth = 3; x.stroke();
    x.fillStyle = boss || PAL.gold; x.beginPath(); x.arc(32, 31, 6, 0, 7); x.fill();
  }
  function hat(x, c0, c1, kind){
    x.fillStyle = lg(x, 8, 20, 56, 52, c0, c1);
    if (kind === 'wizard') { x.beginPath(); x.moveTo(32, 6); x.quadraticCurveTo(38, 26, 50, 46); x.quadraticCurveTo(32, 52, 14, 46); x.quadraticCurveTo(26, 26, 32, 6); x.fill(); x.fillStyle = c1; x.beginPath(); x.ellipse(32, 47, 26, 6, 0, 0, 7); x.fill(); x.fillStyle = PAL.gold; x.beginPath(); x.arc(32, 34, 3.4, 0, 7); x.fill(); }
    else if (kind === 'crown') { x.beginPath(); x.moveTo(12, 46); x.lineTo(8, 20); x.lineTo(21, 32); x.lineTo(32, 12); x.lineTo(43, 32); x.lineTo(56, 20); x.lineTo(52, 46); x.closePath(); x.fill(); x.fillStyle = PAL.red; x.beginPath(); x.arc(32, 36, 4, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(21, 38, 2, 0, 7); x.arc(43, 38, 2, 0, 7); x.fill(); }
    else if (kind === 'santa') { x.beginPath(); x.moveTo(24, 44); x.quadraticCurveTo(26, 10, 50, 14); x.quadraticCurveTo(44, 24, 46, 44); x.closePath(); x.fill(); x.fillStyle = PAlWhite(); rr(x, 16, 42, 34, 8, 4); x.fill(); x.beginPath(); x.arc(51, 16, 5, 0, 7); x.fill(); }
    else if (kind === 'helm') { x.beginPath(); x.moveTo(20, 50); x.lineTo(20, 24); x.quadraticCurveTo(32, 6, 44, 24); x.lineTo(44, 50); x.closePath(); x.fill(); x.fillStyle = '#141c2a'; rr(x, 24, 28, 16, 5, 2); x.fill(); x.fillStyle = PAL.red; x.beginPath(); x.moveTo(32, 12); x.quadraticCurveTo(40, 2, 46, 8); x.quadraticCurveTo(38, 10, 34, 18); x.fill(); }
    else { x.beginPath(); x.moveTo(32, 12); x.quadraticCurveTo(44, 30, 42, 40); x.lineTo(22, 40); x.quadraticCurveTo(20, 30, 32, 12); x.fill(); x.fillStyle = c1; x.beginPath(); x.ellipse(32, 42, 28, 7, 0, 0, 7); x.fill(); x.fillStyle = PAL.gold; rr(x, 22, 34, 20, 4, 2); x.fill(); }
  }
  function PAlWhite(){ return '#f4f1e6'; }
  function cape(x, c0, c1){
    x.fillStyle = lg(x, 14, 10, 50, 56, c0, c1);
    x.beginPath(); x.moveTo(22, 10); x.quadraticCurveTo(32, 4, 42, 10); x.lineTo(54, 54); x.quadraticCurveTo(42, 50, 32, 54); x.quadraticCurveTo(22, 50, 10, 54); x.closePath(); x.fill();
    x.strokeStyle = PAL.gold; x.lineWidth = 2.4; x.beginPath(); x.moveTo(22, 11); x.quadraticCurveTo(32, 5, 42, 11); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.moveTo(32, 16); x.lineTo(38, 38); x.lineTo(32, 48); x.lineTo(26, 38); x.closePath(); x.fill();
  }
  function potion(x, c0, c1, big){
    const r = big ? 16 : 14;
    x.fillStyle = 'rgba(255,255,255,.21)'; x.beginPath(); x.arc(32, 38, r, 0, 7); x.fill();
    x.fillStyle = lg(x, 20, 30, 44, 52, c0, c1);
    x.beginPath(); x.arc(32, 40, r - 3, 0.15, Math.PI - 0.15); x.lineTo(32, 30); x.closePath(); x.fill();
    x.strokeStyle = '#e9edf5'; x.lineWidth = 3; x.beginPath(); x.arc(32, 38, r, 0, 7); x.stroke();
    x.fillStyle = PAL.wood; rr(x, 27, 14, 10, 9, 3); x.fill(); x.fillStyle = '#d8cfc0'; rr(x, 26, 21, 12, 5, 2); x.fill();
    x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(26, 36, 3, 5, -0.5, 0, 7); x.fill();
  }
  function orb(x, c0, c1, great){
    x.fillStyle = lg(x, 14, 12, 50, 52, c0, c1); x.beginPath(); x.arc(32, 32, great ? 22 : 19, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 2.4; x.beginPath(); x.arc(32, 32, great ? 22 : 19, 0, 7); x.stroke();
    x.fillStyle = 'rgba(20,26,38,.65)'; x.beginPath(); x.arc(32, 32, 6, 0, 7); x.fill();
    x.strokeStyle = 'rgba(20,26,38,.65)'; x.lineWidth = 2; x.beginPath(); x.moveTo(12, 32); x.quadraticCurveTo(32, 24, 52, 32); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(24, 24, 4.5, 0, 7); x.fill();
    if (great) { x.fillStyle = PAL.gold; [[20, 14], [46, 16], [44, 48]].forEach(p => { x.beginPath(); x.arc(p[0], p[1], 2.4, 0, 7); x.fill(); }); }
  }
  function stone(x){ x.fillStyle = lg(x, 16, 10, 48, 54, '#cfe0f5', '#6c86b8'); x.beginPath(); x.moveTo(32, 6); x.lineTo(52, 18); x.lineTo(52, 46); x.lineTo(32, 58); x.lineTo(12, 46); x.lineTo(12, 18); x.closePath(); x.fill(); x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 2; x.beginPath(); x.moveTo(12, 18); x.lineTo(32, 30); x.lineTo(52, 18); x.moveTo(32, 30); x.lineTo(32, 58); x.stroke(); x.fillStyle = PAL.gold; x.beginPath(); x.arc(32, 32, 3, 0, 7); x.fill(); }
  function scroll(x, c0, c1, seal){
    x.fillStyle = lg(x, 12, 18, 52, 46, c0, c1); rr(x, 12, 18, 40, 28, 3); x.fill();
    x.fillStyle = '#e8d8ae'; rr(x, 8, 16, 8, 32, 4); x.fill(); rr(x, 48, 16, 8, 32, 4); x.fill();
    x.strokeStyle = 'rgba(90,60,30,.55)'; x.lineWidth = 1.6; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(20, 25 + i * 6); x.lineTo(44, 25 + i * 6); x.stroke(); }
    x.fillStyle = seal; x.beginPath(); x.arc(32, 32, 4.5, 0, 7); x.fill();
  }
  function egg(x, c0, c1, spots){
    x.fillStyle = lg(x, 20, 8, 46, 56, c0, c1); x.beginPath(); x.ellipse(32, 33, 17, 23, 0, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.65)'; x.lineWidth = 2; x.beginPath(); x.ellipse(32, 33, 17, 23, 0, 0, 7); x.stroke();
    x.fillStyle = spots; [[24, 24, 4], [40, 30, 3.2], [30, 42, 3.8], [42, 44, 2.6]].forEach(p => { x.beginPath(); x.arc(p[0], p[1], p[2], 0, 7); x.fill(); });
    x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(25, 20, 3, 5, -0.4, 0, 7); x.fill();
  }
  function fish(x, c0, c1, big){
    x.fillStyle = lg(x, 10, 22, 54, 42, c0, c1);
    x.beginPath(); x.moveTo(10, 32); x.quadraticCurveTo(26, 14, 46, 26); x.lineTo(56, 18); x.lineTo(54, 32); x.lineTo(56, 46); x.lineTo(46, 38); x.quadraticCurveTo(26, 50, 10, 32); x.closePath(); x.fill();
    x.fillStyle = '#1b2433'; x.beginPath(); x.arc(22, 29, 2.6, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 1.6; x.beginPath(); x.arc(30, 32, big ? 12 : 9, -0.9, 0.9); x.stroke();
  }
  function carrot(x){ x.fillStyle = lg(x, 18, 22, 44, 58, '#ffb04a', '#e06a1a'); x.beginPath(); x.moveTo(44, 22); x.quadraticCurveTo(48, 30, 16, 56); x.quadraticCurveTo(20, 38, 36, 20); x.closePath(); x.fill(); x.fillStyle = PAL.leaf; [[40, 16], [48, 12], [44, 20]].forEach((p, i) => { x.beginPath(); x.ellipse(p[0], p[1], 4, 9, 0.5 + i * 0.6, 0, 7); x.fill(); }); x.strokeStyle = 'rgba(140,60,10,.5)'; x.lineWidth = 1.5; [[34, 30], [30, 38], [26, 45]].forEach(p => { x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0] + 6, p[1] - 2); x.stroke(); }); }
  function strawberry(x){ x.fillStyle = lg(x, 18, 20, 46, 56, '#ff6a6a', '#c41f2e'); x.beginPath(); x.moveTo(32, 56); x.quadraticCurveTo(10, 44, 14, 26); x.quadraticCurveTo(32, 14, 50, 26); x.quadraticCurveTo(54, 44, 32, 56); x.fill(); x.fillStyle = PAL.leaf; x.beginPath(); x.moveTo(20, 24); x.lineTo(32, 30); x.lineTo(44, 24); x.lineTo(38, 18); x.lineTo(32, 24); x.lineTo(26, 18); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,240,180,.85)'; [[26, 34], [38, 34], [32, 44], [40, 42], [24, 44]].forEach(p => { x.beginPath(); x.ellipse(p[0], p[1], 1.5, 2.4, 0, 0, 7); x.fill(); }); }
  function pumpkin(x){ x.fillStyle = lg(x, 14, 20, 50, 56, '#ffd45e', '#d98a10'); [[20, 38, 10, 15], [32, 36, 12, 17], [44, 38, 10, 15]].forEach(p => { x.beginPath(); x.ellipse(p[0], p[1], p[2], p[3], 0, 0, 7); x.fill(); }); x.strokeStyle = PAL.wood; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(32, 20); x.quadraticCurveTo(34, 12, 40, 10); x.stroke(); x.fillStyle = '#5a3a12'; x.beginPath(); x.moveTo(24, 36); x.lineTo(29, 42); x.lineTo(24, 42); x.closePath(); x.fill(); x.beginPath(); x.moveTo(40, 36); x.lineTo(35, 42); x.lineTo(40, 42); x.closePath(); x.fill(); }
  function moonflower(x){ x.strokeStyle = PAL.leaf; x.lineWidth = 4; x.beginPath(); x.moveTo(32, 56); x.lineTo(32, 26); x.stroke(); x.fillStyle = PAL.leaf; x.beginPath(); x.ellipse(22, 44, 9, 4, 0.5, 0, 7); x.fill(); x.beginPath(); x.ellipse(42, 40, 9, 4, -0.5, 0, 7); x.fill(); x.fillStyle = lg(x, 14, 8, 50, 32, '#e8f8ff', '#7fc8ff'); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 - 1.57; x.beginPath(); x.ellipse(32 + Math.cos(a) * 9, 20 + Math.sin(a) * 9, 6.5, 5, a, 0, 7); x.fill(); } x.fillStyle = PAL.gold; x.beginPath(); x.arc(32, 20, 4.4, 0, 7); x.fill(); }
  function jelly(x){ x.fillStyle = 'rgba(120,220,150,.55)'; x.beginPath(); x.moveTo(16, 46); x.quadraticCurveTo(16, 16, 32, 14); x.quadraticCurveTo(48, 16, 48, 46); x.quadraticCurveTo(32, 54, 16, 46); x.fill(); x.strokeStyle = '#b7f5c8'; x.lineWidth = 2.4; x.stroke(); x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(25, 28, 4, 7, -0.4, 0, 7); x.fill(); x.fillStyle = '#1b2433'; x.beginPath(); x.arc(27, 36, 2.4, 0, 7); x.arc(38, 36, 2.4, 0, 7); x.fill(); }
  function fang(x){ x.fillStyle = lg(x, 20, 10, 46, 54, '#fff6e0', '#d8b98a'); x.beginPath(); x.moveTo(20, 14); x.quadraticCurveTo(32, 10, 44, 14); x.quadraticCurveTo(40, 40, 34, 54); x.quadraticCurveTo(28, 40, 20, 14); x.fill(); x.strokeStyle = 'rgba(120,90,50,.6)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(26, 20); x.quadraticCurveTo(32, 34, 34, 46); x.stroke(); }
  function shard(x){ x.fillStyle = lg(x, 16, 10, 48, 54, '#c8a6ff', '#6a3ec0'); x.beginPath(); x.moveTo(32, 6); x.lineTo(46, 26); x.lineTo(38, 58); x.lineTo(22, 46); x.lineTo(18, 22); x.closePath(); x.fill(); x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.moveTo(32, 6); x.lineTo(46, 26); x.lineTo(32, 30); x.closePath(); x.fill(); }
  function scale(x){ x.fillStyle = lg(x, 16, 12, 48, 52, '#ff9a4a', '#c0301e'); x.beginPath(); x.moveTo(32, 8); x.quadraticCurveTo(54, 22, 48, 44); x.quadraticCurveTo(32, 58, 16, 44); x.quadraticCurveTo(10, 22, 32, 8); x.fill(); x.strokeStyle = PAL.gold; x.lineWidth = 2.4; x.beginPath(); x.moveTo(32, 14); x.quadraticCurveTo(48, 26, 42, 42); x.quadraticCurveTo(32, 50, 22, 42); x.quadraticCurveTo(16, 26, 32, 14); x.stroke(); }
  function berry(x){ x.fillStyle = lg(x, 16, 16, 48, 50, '#ff8a5a', '#c0302a'); [[24, 34], [40, 34], [32, 24], [32, 44]].forEach(p => { x.beginPath(); x.arc(p[0], p[1], 9, 0, 7); x.fill(); }); x.fillStyle = PAL.leaf; x.beginPath(); x.ellipse(38, 14, 10, 4.5, -0.5, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(21, 30, 2.6, 0, 7); x.arc(29, 20, 2.2, 0, 7); x.fill(); }
  function charm(x){ x.strokeStyle = PAL.gold; x.lineWidth = 3; x.beginPath(); x.moveTo(32, 8); x.lineTo(32, 20); x.stroke(); x.fillStyle = lg(x, 18, 18, 46, 54, '#ffe08a', '#c98a10'); x.beginPath(); x.moveTo(32, 18); x.lineTo(48, 32); x.lineTo(32, 56); x.lineTo(16, 32); x.closePath(); x.fill(); x.fillStyle = '#7a3e00'; x.beginPath(); x.arc(32, 34, 6, 0, 7); x.fill(); x.fillStyle = PAL.gold; x.beginPath(); x.arc(32, 34, 2.6, 0, 7); x.fill(); }
  function snack(x){ x.fillStyle = lg(x, 12, 16, 52, 50, '#f3c98a', '#b07a3e'); x.beginPath(); x.ellipse(32, 34, 22, 16, 0, 0, 7); x.fill(); x.fillStyle = '#7a4a22'; x.beginPath(); x.arc(24, 32, 2.4, 0, 7); x.arc(34, 28, 2.4, 0, 7); x.arc(40, 38, 2.4, 0, 7); x.arc(28, 40, 2, 0, 7); x.fill(); x.fillStyle = PAL.pink; x.beginPath(); x.arc(32, 22, 4, 0, 7); x.fill(); }
  function coin(x){ x.fillStyle = lg(x, 14, 12, 50, 52, '#ffe58a', '#b8801a'); x.beginPath(); x.arc(32, 32, 21, 0, 7); x.fill(); x.strokeStyle = '#fff2b8'; x.lineWidth = 2.4; x.beginPath(); x.arc(32, 32, 21, 0, 7); x.stroke(); x.fillStyle = '#8a5a10'; x.font = 'bold 24px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('G', 32, 34); }
  function itemIcon(x, kind){
    switch (kind) {
      case 'wood_stick': x.strokeStyle = lg(x, 10, 50, 54, 12, PAL.wood, PAL.woodD); x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(14, 50); x.lineTo(48, 14); x.stroke(); x.fillStyle = PAL.woodD; x.beginPath(); x.arc(48, 14, 6, 0, 7); x.fill(); x.fillStyle = PAL.wood; x.beginPath(); x.arc(20, 34, 3, 0, 7); x.fill(); break;
      case 'rusty_blade': blade(x, '#d8b088', '#7a5638', 26, 7); break;
      case 'sword_1handed': blade(x, '#ffffff', '#9aa9c2', 27, 7); break;
      case 'sword_2handed': blade(x, '#ffffff', '#8a9ab8', 29, 9); break;
      case 'legend_sword': x.save(); x.shadowColor = '#ffd45e'; x.shadowBlur = 14; blade(x, '#fff6d0', '#e0a820', 29, 9); x.restore(); break;
      case 'dagger': blade(x, '#e8f0ff', '#7a8aa6', 20, 5.5); break;
      case 'axe_1handed': axe(x); break;
      case 'axe_2handed': x.save(); x.translate(4, 0); axe(x); x.restore(); break;
      case 'staff': x.strokeStyle = lg(x, 14, 52, 46, 10, PAL.wood, PAL.woodD); x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(16, 54); x.lineTo(42, 16); x.stroke(); x.fillStyle = lg(x, 32, 4, 54, 26, '#d8f4ff', '#4aa3ff'); x.beginPath(); x.arc(44, 14, 9, 0, 7); x.fill(); x.strokeStyle = '#bfe8ff'; x.lineWidth = 2; x.stroke(); break;
      case 'wooden_lid': shield(x, '#b88a52', '#7a4f28', '#5a3a18'); break;
      case 'wood_shield': shield(x, '#c89a5a', '#7a5230'); break;
      case 'steel_shield': shield(x, '#eef3fb', '#8090aa'); break;
      case 'knight_helm': hat(x, '#dfe7f2', '#8b9ab2', 'helm'); break;
      case 'adventurer_hat': hat(x, '#b88a52', '#7a5230', 'adventurer'); break;
      case 'wizard_hat': hat(x, '#7a5ae0', '#4a34a0', 'wizard'); break;
      case 'santa_hat': hat(x, '#e0433c', '#a02026', 'santa'); break;
      case 'golden_crown': hat(x, '#ffe58a', '#c98a10', 'crown'); break;
      case 'basic_cape': cape(x, '#c0282e', '#7a1418'); break;
      case 'star_cape': cape(x, '#8a6af0', '#3a2280'); break;
      case 'royal_cape': cape(x, '#7b2ecb', '#3a1260'); break;
      case 'potion': potion(x, '#ff7a7a', '#c41f2e'); break;
      case 'orb': orb(x, '#8fd8ff', '#2a6fc0'); break;
      case 'greatOrb': orb(x, '#ffe08a', '#c98a10', true); break;
      case 'stone': stone(x); break;
      case 'snack': snack(x); break;
      case 'petSnack': x.fillStyle = lg(x, 14, 26, 50, 56, '#e8b060', '#8a4a1e'); x.beginPath(); x.ellipse(32, 40, 20, 13, 0, 0, 7); x.fill(); x.strokeStyle = PAL.white; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(16, 38); x.lineTo(48, 44); x.stroke(); x.beginPath(); x.moveTo(48, 38); x.lineTo(16, 44); x.stroke(); break;
      case 'charm': charm(x); break;
      case 'jelly': jelly(x); break;
      case 'fang': fang(x); break;
      case 'shard': shard(x); break;
      case 'scale': scale(x); break;
      case 'berry': berry(x); break;
      case 'carrot': carrot(x); break;
      case 'strawberry': strawberry(x); break;
      case 'goldenPumpkin': pumpkin(x); break;
      case 'moonflower': moonflower(x); break;
      case 'moonHerb': x.strokeStyle = lg(x, 20, 56, 40, 14, '#bfeed0', '#2e7a52'); x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(32, 56); x.lineTo(32, 18); x.stroke(); for (let k = 0; k < 4; k++) { const yy = 44 - k * 9, dir = k % 2 ? 1 : -1; x.fillStyle = (k % 2 ? '#8fe6a8' : '#c8ffd8'); x.beginPath(); x.ellipse(32 + dir * 11, yy, 11, 5, dir * 0.55, 0, 7); x.fill(); } x.fillStyle = '#e8fbff'; x.beginPath(); x.arc(32, 14, 5, 0, 7); x.fill(); x.strokeStyle = '#7fe6ff'; x.lineWidth = 1.6; x.stroke(); break;
      case 'moonEel': x.fillStyle = lg(x, 10, 22, 54, 46, '#c8ecff', '#3a6ea8'); x.beginPath(); x.moveTo(10, 44); x.quadraticCurveTo(20, 22, 34, 30); x.quadraticCurveTo(44, 36, 52, 22); x.quadraticCurveTo(58, 34, 50, 42); x.quadraticCurveTo(42, 50, 34, 42); x.quadraticCurveTo(22, 38, 14, 52); x.closePath(); x.fill(); x.fillStyle = '#1b2433'; x.beginPath(); x.arc(46, 31, 2.2, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1.4; x.beginPath(); x.arc(30, 38, 8, -0.6, 1.0); x.stroke(); break;
      case 'scrollNormal': scroll(x, '#f0e4c2', '#c8b586', '#3a6ab8'); break;
      case 'scrollBless': scroll(x, '#fff3c8', '#e2c06a', '#ffd45e'); break;
      case 'scrollCurse': scroll(x, '#d8c6f0', '#8a60c0', '#5a1e8a'); break;
      case 'scrollProtect': scroll(x, '#d8f0ff', '#7fb8d8', '#2a7ab0'); break;
      case 'egg': egg(x, '#f4ead2', '#c8b890', '#d8a078'); break;
      case 'minnow': fish(x, '#cfd8e8', '#7a8aa6'); break;
      case 'carp': fish(x, '#ffb86a', '#c06a1a'); break;
      case 'moonTrout': fish(x, '#c8ecff', '#4a90c2'); break;
      case 'goldenKoi': fish(x, '#ffe58a', '#c98a10', true); break;
      case 'legendFish': fish(x, '#e0c8ff', '#6a3ec0', true); break;
      case 'coin': coin(x); break;
      default: x.fillStyle = '#5a6a82'; rr(x, 16, 20, 32, 28, 5); x.fill(); x.strokeStyle = '#9fb2cc'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(22, 26); x.lineTo(42, 26); x.moveTo(22, 34); x.lineTo(42, 34); x.stroke(); break;
    }
  }
  function url(id){
    if (cache[id]) return cache[id];
    try {
      const c = document.createElement('canvas'); c.width = 64; c.height = 64;
      const x = c.getContext('2d');
      // 등급 원형 배경
      const g = x.createRadialGradient(32, 26, 4, 32, 32, 34);
      g.addColorStop(0, '#2d3b55'); g.addColorStop(1, '#0c1320');
      x.fillStyle = g; rr(x, 1, 1, 62, 62, 14); x.fill();
      x.strokeStyle = 'rgba(243,222,176,.55)'; x.lineWidth = 2; rr(x, 1.5, 1.5, 61, 61, 13.5); x.stroke();
      x.save(); itemIcon(x, id); x.restore();
      cache[id] = c.toDataURL('image/png');
    } catch (e) { cache[id] = ''; }
    return cache[id];
  }
  function has(id){ return id != null && id !== '' && id !== 'item' && !/^(none|auto)$/.test(id); }
  /* ---- v7.3: Tinker Tavern Dusk 아이콘 + 등급 프레임 (있으면 우선) · 없으면 game-icons 모노크롬 → 캔버스 폴백 ---- */
  const TT_MAP = {
    wood_stick: 'wood-log', rusty_blade: 'longsword', sword_1handed: 'longsword', sword_2handed: 'longsword', legend_sword: 'longsword',
    old_staff: 'magic-staff-blue', old_dagger: 'dagger',
    axe_1handed: 'battle-axe', axe_2handed: 'battle-axe', staff: 'magic-staff-blue',
    wooden_lid: 'round-shield', wood_shield: 'round-shield', steel_shield: 'round-shield', knight_helm: 'knight-helmet',
    potion: 'potion-round-red', orb: 'crystal-ball-purple', greatOrb: 'crystal-ball-blue', stone: 'gem-round-blue',
    snack: 'apple', petSnack: 'bread', charm: 'amulet-red', scrollNormal: 'spell-book-blue', scrollBless: 'spell-book-blue',
    scrollCurse: 'spell-book-red', scrollProtect: 'amulet-blue', coin: 'coin-gold', item: 'spell-book-blue',
    gold: 'coin-gold', money: 'money-bag', shard: 'gem-round-red', wood: 'wood-log', ruby: 'gem-round-red', sapphire: 'gem-round-blue',
    carrot: 'apple', berry: 'apple', egg: 'treasure-chest', book: 'spell-book-blue'
  };
  const TT_RARITY = {
    legend_sword: 'legendary', golden_crown: 'legendary', royal_cape: 'legendary', greatOrb: 'epic', charm: 'epic', star_cape: 'epic',
    steel_shield: 'rare', knight_helm: 'rare', scrollBless: 'rare', scrollCurse: 'rare', scrollProtect: 'rare', wizard_hat: 'rare', stone: 'rare', shard: 'rare'
  };
  function ttHtml(id, size){
    try {
      if (!window.TTIcons) return '';
      const name = TT_MAP[id] || (TTIcons.has(id) ? id : null);
      const rar = TT_RARITY[id] || 'common';
      const frameSvg = TTIcons.frame('square-' + rar);
      const ic = name ? TTIcons.icon(name, 64) : ((window.GIcons && GIcons.has(id)) ? GIcons.svg(id, 64) : '');
      if (!ic) return '';
      const px = size || 40;
      return '<span class="tt-slot" data-rar="' + rar + '" style="width:' + px + 'px;height:' + px + 'px">' + (frameSvg ? '<span class="tt-frame">' + frameSvg + '</span>' : '') + '<span class="tt-art">' + ic + '</span></span>';
    } catch (e) { return ''; }
  }
  function img(id, size){
    const s = size || 22;
    if (!has(id)) return '';
    const tt = ttHtml(id, s);
    if (tt) return tt;
    if (window.GIcons && GIcons.has(id)) return GIcons.svg(id, s, 'v7-ic');
    const u = url(id);
    if (!u) return '';
    return '<img class="v7-ic" src="' + u + '" width="' + s + '" height="' + s + '" alt="" aria-hidden="true" draggable="false">';
  }
  return { url, img, has, ttHtml };
})();
