/* 🐾 팡팡 펫 월드 (PANGPANG PET WORLD) v10.0 — petland-v100.js
   ① 캔버스 폰트 전역 Jalnan 강제  ② 타이틀 잠금 + 전환 커튼  ③ v100 에셋 프리로드
   ④ 경품 교환소·상점 변경권·가방·결과 카드 아이템 PNG 연동  ⑤ 카페 12종 메뉴 보드
   ⑥ 월드 라벨 크리스프 pill  ⑦ 기타 마무리 */
window.CPL = window.CPL || {};
(function(D){
'use strict';
const W = D.W, UI = D.UI, V96 = D.V96;
const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
const Q = '?v=37';
const MG = (p) => /^assets\//.test(p) ? p : 'assets/minigames/' + p + (/[.](png|jpg|jpeg|webp)$/i.test(p) ? '' : '.png') + Q;
const SRC_OF = (p) => /^assets\//.test(p) ? p + (p.indexOf('?') >= 0 ? '' : '?v=54') : MG(p);

/* ---------------- ① 캔버스 폰트: 여기어때 잘난체 단일 ---------------- */
try {
  const proto = window.CanvasRenderingContext2D && window.CanvasRenderingContext2D.prototype;
  const desc = proto && Object.getOwnPropertyDescriptor(proto, 'font');
  if (desc && desc.set) {
    Object.defineProperty(proto, 'font', {
      configurable: true, enumerable: desc.enumerable,
      get: desc.get,
      set: function(v){
        let s = String(v == null ? '' : v);
        const m = s.match(/^\s*((?:\d+\s+)?[\d.]+px(?:\s*\/\s*[\d.]+)?)\s+/);
        if (m) s = m[1] + " 'Jalnan', 'yg-jalnan', sans-serif";
        try { desc.set.call(this, s); } catch (e) {}
      }
    });
  }
} catch (e) {}

/* ---------------- ② 타이틀 잠금 + 전환 커튼 ---------------- */
(function initTitleAndCurtain(){
  const cur = document.createElement('div'); cur.id = 'v100Curtain'; cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = '<div class="gds-front gds-brand gds-brand-small"><img class="gds-brand-name gds-brand-logo" src="assets/brand/title-logo.webp" alt="PANGPANG PET WORLD" decoding="async"><span class="gds-brand-ko">팡팡 펫 월드</span></div>';
  document.body.appendChild(cur);
  let offT = null;
  D.v100Curtain = {
    on(){ if (offT) { clearTimeout(offT); offT = null; } cur.classList.add('on'); },
    off(ms){ if (offT) clearTimeout(offT); offT = setTimeout(() => { cur.classList.remove('on'); offT = null; }, ms == null ? 0 : ms); }
  };
  document.addEventListener('click', (e) => {
    if (e.target && e.target.closest && e.target.closest('#crStart')) { D.v100Curtain.on(); setTimeout(() => { if (!$('#v96Cutscene')) D.v100Curtain.off(0); }, 240); setTimeout(() => D.v100Curtain.off(0), 520); }
    if (e.target && e.target.closest && e.target.closest('#v96CutSkip')) { D.v100Curtain.on(); D.v100Curtain.off(620); }
  }, true);
  /* 컷신 DOM 이 사라지는 순간 → 필드 전환 커튼 0.35s 페이드아웃 */
  try {
    const mo = new MutationObserver((muts) => {
      for (const m of muts) for (const n of m.removedNodes) { if (n && n.id === 'v96Cutscene') { D.v100Curtain.on(); setTimeout(() => D.v100Curtain.off(0), 40); setTimeout(() => D.v100Curtain.off(0), 120); } }
    });
    mo.observe(document.body, { childList: true });
  } catch (e) {}

})();

/* ---------------- ③ v100 / v100-extra 에셋 프리로드 ---------------- */
try {
  const names = ['v100/m3-candy-1','v100/m3-candy-2','v100/m3-candy-3','v100/m3-candy-4','v100/m3-candy-5','v100/m3-candy-6','v100/m3-rocket-h','v100/m3-rocket-v','v100/m3-bomb','v100/m3-rainbow',
    'v100/arrow-up','v100/arrow-right','v100/arrow-down','v100/arrow-left','v100/potion-flask-2','v100/potion-flask-cap','v100/potion-cap-star',
    'v100-extra/bf-step-open','v100-extra/bf-step-batter','v100-extra/bf-step-bean','v100-extra/bf-step-cream','v100-extra/bf-step-closed','v100-extra/bf-step-burnt'];
  names.forEach(n => { try { V96.mgImg(n); } catch (e) {} });
  ['v100/arrow-bg','v100/potion-bg','v100/helix-bg','v100/match3-bg','v100/petdoku-bg','v100/arena-cup-bg'].forEach(n => { try { V96.bgImg(n); } catch (e) {} });
} catch (e) {}

/* ---------------- ⑥ 월드 라벨 크리스프 pill (CSS 보강용 클래스) ---------------- */
try {
  const st = document.createElement('style'); st.id = 'v100-inline';
  st.textContent = "@media (orientation:landscape) and (max-height:500px){ #v100Curtain .v100-cd-logo{ font-size:20px; } }\n" +
    ".wild-label{ background:rgba(255,248,236,.94) !important; color:#181c28 !important; border:2px solid #4a3321 !important; box-shadow:0 2px 0 rgba(74,51,33,.55); font-family:'Jalnan',sans-serif !important; font-weight:400 !important; font-size:12px !important; padding:1px 8px 2px !important; }\n" +
    ".wild-label.near{ background:#FFE08A !important; color:#181c28 !important; border-color:#181c28 !important; }\n" +
    ".poi-label{ font-family:'Jalnan',sans-serif !important; }\n" +
    "#cafeMenuBoard{ position:absolute; left:12px; right:12px; top:calc(env(safe-area-inset-top,0px) + 176px); z-index:70; display:flex; gap:6px; overflow-x:auto; padding:6px 8px; background:rgba(255,248,236,.94); border:2.5px solid #4a3321; border-radius:16px; box-shadow:0 4px 0 rgba(74,51,33,.5); pointer-events:auto; scrollbar-width:none; }\n" +
    "#cafeMenuBoard::-webkit-scrollbar{ display:none; }\n" +
    "#cafeMenuBoard .cm-item{ flex:none; width:58px; display:flex; flex-direction:column; align-items:center; gap:2px; background:transparent; border:0; padding:0; color:#181c28; font-family:'Jalnan',sans-serif; }\n" +
    "#cafeMenuBoard .cm-item img{ width:50px; height:50px; object-fit:contain; display:block; filter:drop-shadow(0 2px 0 rgba(74,51,33,.25)); }\n" +
    "#cafeMenuBoard .cm-item b{ font-size:12px; font-weight:400; white-space:nowrap; }\n" +
    "body:not(.mode-cafe) #cafeMenuBoard{ display:none !important; }\n" +
    ".v100-item-ico{ width:36px; height:36px !important; display:inline-grid !important; place-items:center; }\n" +
    ".v100-item-ico img{ width:36px; height:36px; object-fit:contain; display:block; }\n" +
    ".v100-shop-itemimg{ width:56px !important; height:56px !important; object-fit:contain; }\n" +
    "#arcadeResult .res-reward img.v100-rw-img, .v100-rw-img{ width:26px; height:26px; object-fit:contain; vertical-align:middle; }\n";
  document.head.appendChild(st);
} catch (e) {}

/* ---------------- ④ 아이템 PNG 연동 (교환소 · 상점 변경권 · 가방 · 결과 카드) ---------------- */
const ITEM_PNG = {
  coin: 'assets/icons/chibi/128/coin.png?v=154', candy: 'assets/icons/chibi/128/evo_candy.png?v=154', gacha: 'assets/icons/chibi/128/gacha_ticket.png?v=154', egg: 'assets/icons/chibi/128/egg.png?v=154',
  scroll: 'assets/icons/chibi/128/upgrade_stone.png?v=154', decor: 'assets/icons/chibi/128/furniture_gift.png?v=154', goldcandy: 'assets/icons/chibi/128/gold_candy.png?v=154', legendgear: 'assets/icons/chibi/128/dragon_blade.png?v=154',
  clsChange: 'assets/icons/chibi/128/ticket_class.png?v=154', nameChange: 'assets/icons/chibi/128/ticket_name.png?v=154',
  spicy_grill: 'assets/icons/chibi/128/spicy_grill.png?v=154', buff_ticket: 'assets/icons/chibi/128/buff_ticket.png?v=154', aura_shard: 'assets/icons/chibi/128/aura_shard.png?v=154',
  potion: 'assets/icons/chibi/128/potion.png?v=154', mpPotion: 'assets/icons/chibi/128/mp_potion.png?v=154', treasure: 'v100-extra/item-treasure-map', gem: 'assets/icons/chibi/128/gem.png?v=154'
};
function decorateItems(root){
  if (!root) return;
  /* 경품 교환소 */
  root.querySelectorAll('.v96-exitem').forEach(el => {
    const b = el.querySelector('[data-ex-buy]'); if (!b) return; const id = b.getAttribute('data-ex-buy'); const p = ITEM_PNG[id]; if (!p) return;
    const ico = el.querySelector('.vex-ico'); if (ico && (!ico.querySelector('img') || ico.querySelector('img').getAttribute('src') !== SRC_OF(p))) { ico.classList.add('v100-item-ico'); ico.innerHTML = '<img src="' + SRC_OF(p) + '" alt="" draggable="false">'; }
  });
  /* 상점 변경권 카드 */
  root.querySelectorAll('.shop-card').forEach(el => {
    const b = el.querySelector('[data-shop-buy^="ticket:"]'); if (!b) return; const id = (b.getAttribute('data-shop-buy') || '').split(':')[1]; const p = ITEM_PNG[id]; if (!p) return;
    const th = el.querySelector('.shop-thumb'); if (th) { if (th.getAttribute('data-item-png') === p) return; th.setAttribute('data-item-png', p); th.classList.add('v100-shop-itemimg'); th.classList.remove('ph'); th.innerHTML = '<img src="' + MG(p) + '" alt="" draggable="false">'; }
  });
  /* 가방: 변경권/소모품 옆 아이콘 */
  root.querySelectorAll('.bag-body [data-bag-item], .bag-body .bag-card, .bag-body .v96-bagrow').forEach(el => {});
}
try {
  const _ex = V96.openExchange;
  if (_ex) V96.openExchange = function(){ const r = _ex.apply(this, arguments); try { decorateItems($('#v96ExchangeModal') || document); } catch (e) {} return r; };
  if (W.renderShop) { const _rs = W.renderShop; W.renderShop = function(){ const r = _rs.apply(this, arguments); try { decorateItems($('#shopBody')); } catch (e) {} return r; }; }
  const mo = new MutationObserver(() => { try { if ($('#v96ExchangeModal')) decorateItems($('#v96ExchangeModal')); if ($('#shopBody')) decorateItems($('#shopBody')); } catch (e) {} });
  mo.observe(document.body, { childList: true, subtree: true });
} catch (e) {}
/* 결과 카드 보상 아이콘: 코인/간식/진화사탕/티켓 문구를 PNG로 치환 */
try {
  const mo2 = new MutationObserver(() => {
    const res = $('#arcadeResult'); if (!res || !res.classList.contains('on')) return;
    res.querySelectorAll('.res-reward span, .res-rewards span, .res-row span').forEach(sp => {
      if (sp.querySelector('img.v100-rw-img')) return; const t = sp.textContent || '';
      let p = null; if (/코인/.test(t)) p = 'assets/icons/chibi/128/coin.png?v=154'; else if (/진화\s*사탕/.test(t)) p = 'assets/icons/chibi/128/evo_candy.png?v=154'; else if (/티켓/.test(t)) p = 'assets/icons/chibi/128/arcade_ticket.png?v=154'; else if (/보석/.test(t)) p = 'assets/icons/chibi/128/gem.png?v=154'; else if (/뽑기권/.test(t)) p = 'assets/icons/chibi/128/gacha_ticket.png?v=154'; else if (/포션|체력/.test(t)) p = 'assets/icons/chibi/128/potion.png?v=154';
      if (p) { sp.insertAdjacentHTML('afterbegin', '<img class="v100-rw-img" src="' + MG(p) + '" alt="">'); }
    });
  });
  mo2.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
} catch (e) {}

/* ---------------- ⑤ 카페 12종 메뉴 보드 ---------------- */
/* v133: 카페 메뉴 12종 전면 치비화 — assets/ 전체 경로(?v=154)라 MG(p) 그대로 통과 */
const CAFE_MENU = [
  ['assets/icons/chibi/128/cafe_latte.png?v=154', '라떼'], ['assets/icons/chibi/128/cafe_cake.png?v=154', '케이크'], ['assets/icons/chibi/128/cafe_waffle.png?v=154', '와플'], ['assets/icons/chibi/128/cafe_parfait.png?v=154', '파르페'], ['assets/icons/chibi/128/cafe_tea.png?v=154', '티'], ['assets/icons/chibi/128/cafe_croissant.png?v=154', '크루아상'],
  ['assets/icons/chibi/128/cafe_macchiato.png?v=154', '마키아또'], ['assets/icons/chibi/128/icecream_cone.png?v=154', '아이스크림'], ['assets/icons/chibi/128/cafe_muffin.png?v=154', '머핀'], ['assets/icons/chibi/128/cafe_bubbletea.png?v=154', '버블티'], ['assets/icons/chibi/128/cafe_pudding.png?v=154', '푸딩'], ['assets/icons/chibi/128/cafe_sandwich.png?v=154', '샌드위치']
];
(function initCafeMenu(){
  const cafe = $('#cafeUI'); if (!cafe || $('#cafeMenuBoard')) return;
  const b = document.createElement('div'); b.id = 'cafeMenuBoard'; b.setAttribute('aria-label', '카페 오늘의 메뉴 12종');
  b.innerHTML = CAFE_MENU.map(([p, ko]) => '<button type="button" class="cm-item" data-cafe-menu="' + ko + '"><img src="' + MG(p) + '" alt="" draggable="false"><b>' + ko + '</b></button>').join('');
  const top = cafe.querySelector('.cafe-top'); if (top && top.parentNode) top.parentNode.insertBefore(b, top.nextSibling); else cafe.appendChild(b);
  b.addEventListener('click', (e) => {
    const it = e.target.closest('[data-cafe-menu]'); if (!it) return;
    try { window.GameAudio && GameAudio.click && GameAudio.click(); } catch (er) {}
    const ko = it.getAttribute('data-cafe-menu');
    /* v87: 메뉴 보드 서빙도 카페 주문/수익 피드백(+코인 팝·가벼운 팡파르)과 연결 — 대기 주문과 맞으면 그 손님에게 서빙 */
    let tip = 0;
    try { if (W.cafeServeDish) { const r = W.cafeServeDish(ko); tip = (r && r.pay) || 0; } } catch (er) {}
    if (!tip) { tip = 5 + ((Math.random() * 10) | 0); const g = D.game; g.coins = (g.coins || 0) + tip; try { D.save(); UI.refreshHud && UI.refreshHud(); } catch (er) {} }
    try { D.save(); } catch (er) {}
    UI.toast(ko + ' 한 잔 서빙! 손님이 팁 +' + tip + ' 코인을 남겼어요', 'good');
  });
})();

})(window.CPL);
