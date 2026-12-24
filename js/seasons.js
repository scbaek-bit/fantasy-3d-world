/* 🍃 몽글 용사단 v6 — 확장형 시즌 데이터 엔진 (JSON 설정 1장으로 시즌 전체 전환) */
window.V6Seasons = (function(){
  'use strict';
  const SEASONS = [
    {
      id: 'spring', code: 'S1', name: 'S1 봄 벚꽃', short: '봄 벚꽃', icon: '🌸',
      sky: { top: '#2f7fd8', mid: '#8fd0ff', bot: '#ffe0ec' },
      fog: { day: '#ffd9e6', night: '#0b1430' },
      sun: { color: '#ffe4c0', mult: 1.0 }, hemi: { sky: '#bfe0ff', ground: '#5a7a42' },
      groundTint: '#ffffff', snowGround: 0,
      particle: { type: 'petal', color: 0xffc0d8, size: 0.3, speed: 0.55, opacity: 0.85 },
      decor: ['spring'], accent: '#ff9ec2',
      limited: { monsters: ['mushroom', 'goblin'], eggs: ['꽃잎 알'], items: ['벚꽃 화관'] },
      pass: [
        { id: 'cap2', icon: '🔮', label: '몬스터 2마리 포획', kind: 'capture', goal: 2, reward: { coins: 120 } },
        { id: 'kill8', icon: '⚔️', label: '몬스터 8마리 처치', kind: 'kill', goal: 8, reward: { stones: 1 } },
        { id: 'fish1', icon: '🎣', label: '낚시 1번 성공', kind: 'fish', goal: 1, reward: { coins: 80 } }
      ]
    },
    {
      id: 'summer', code: 'S2', name: 'S2 여름 해변', short: '여름 해변', icon: '🌊',
      sky: { top: '#0d72d6', mid: '#4fd2ff', bot: '#fff0b8' },
      fog: { day: '#c9f0ff', night: '#081a33' },
      sun: { color: '#fff2c8', mult: 1.1 }, hemi: { sky: '#a8e4ff', ground: '#4a7a3a' },
      groundTint: '#f4fff0', snowGround: 0,
      particle: { type: 'bubble', color: 0x9fe8ff, size: 0.28, speed: -0.35, opacity: 0.8 },
      decor: ['summer'], accent: '#4fd2ff',
      limited: { monsters: ['cactus', 'goblin'], eggs: ['조개 알'], items: ['해변 밀짚모자'] },
      pass: [
        { id: 'cap2', icon: '🔮', label: '몬스터 2마리 포획', kind: 'capture', goal: 2, reward: { coins: 120 } },
        { id: 'harv3', icon: '🧺', label: '수확 3번', kind: 'harvest', goal: 3, reward: { berries: 3 } },
        { id: 'def1', icon: '🏮', label: '등불 디펜스 1회', kind: 'defense', goal: 1, reward: { stones: 2 } }
      ]
    },
    {
      id: 'autumn', code: 'S3', name: 'S3 가을 단풍·할로윈', short: '가을 할로윈', icon: '🎃',
      sky: { top: '#4a3a82', mid: '#e08a4a', bot: '#ffd79a' },
      fog: { day: '#f0c090', night: '#150c22' },
      sun: { color: '#ffb86a', mult: 0.95 }, hemi: { sky: '#ffcfa0', ground: '#6a4a2a' },
      groundTint: '#ffe6c8', snowGround: 0,
      particle: { type: 'leaf', color: 0xff9a3c, size: 0.34, speed: 0.65, opacity: 0.9 },
      decor: ['autumn'], accent: '#ff8a3c',
      limited: { monsters: ['ghost', 'demon', 'wizard'], eggs: ['호박 알'], items: ['마녀 모자'] },
      pass: [
        { id: 'kill10', icon: '⚔️', label: '몬스터 10마리 처치', kind: 'kill', goal: 10, reward: { coins: 150 } },
        { id: 'thief1', icon: '🦹', label: '도둑 1번 체포', kind: 'thief', goal: 1, reward: { orbs: 2 } },
        { id: 'craft1', icon: '🍳', label: '요리/제작 1번', kind: 'craft', goal: 1, reward: { stones: 2 } }
      ]
    },
    {
      id: 'winter', code: 'S4', name: 'S4 겨울 눈·크리스마스', short: '겨울 크리스마스', icon: '❄️',
      sky: { top: '#16305e', mid: '#5a7fb8', bot: '#dfe9f7' },
      fog: { day: '#dce8f5', night: '#0a1228' },
      sun: { color: '#e8f1ff', mult: 0.9 }, hemi: { sky: '#cfe2ff', ground: '#6a7a8a' },
      groundTint: '#e8f2ff', snowGround: 0.62,
      particle: { type: 'snow', color: 0xffffff, size: 0.4, speed: 1.15, opacity: 0.95 },
      decor: ['winter'], accent: '#bfe0ff',
      limited: { monsters: ['yeti', 'ghost'], eggs: ['눈꽃 알'], items: ['산타 모자'] },
      pass: [
        { id: 'cap2', icon: '🔮', label: '몬스터 2마리 포획', kind: 'capture', goal: 2, reward: { coins: 120 } },
        { id: 'harv3', icon: '🧺', label: '수확 3번', kind: 'harvest', goal: 3, reward: { berries: 3 } },
        { id: 'def1', icon: '🏮', label: '등불 디펜스 1회', kind: 'defense', goal: 1, reward: { stones: 2 } },
        { id: 'fish1', icon: '🎣', label: '낚시 1번 성공', kind: 'fish', goal: 1, reward: { coins: 100 } }
      ]
    }
  ];
  const BY_ID = {}; SEASONS.forEach(s => { BY_ID[s.id] = s; BY_ID[s.code] = s; BY_ID[s.name] = s; });
  function get(id){ return BY_ID[id] || null; }
  function list(){ return SEASONS.slice(); }
  function passOf(id){ const s = get(id) || SEASONS[0]; return s.pass.slice(); }
  function next(id){ const i = SEASONS.indexOf(get(id)); return SEASONS[(i + 1 + SEASONS.length) % SEASONS.length]; }
  return { SEASONS, get, list, passOf, next };
})();
