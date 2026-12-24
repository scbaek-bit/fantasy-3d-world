/* 📜 보물 쿡! v6 — 「잃어버린 등불의 마을」 스토리 · 서브스토리 · 세계 이벤트 데이터 */
window.V6Story = (function(){
  'use strict';
  const TITLE = '보물 쿡! — 펫 셰프 배틀 로얄';
  const PROLOGUE = [
    '평화롭던 보물 쿡 광장에 해골 군주가 나타나 황금 보물상자와 식재료를 전부 빼앗아 갔다!',
    '해골 군주는 보물뿐 아니라 요리 냄새까지 탐내는 대식가였다. 던전과 황혼 묘지에 보물과 희귀 재료가 쌓였다.',
    '묘지·던전을 뒤져 재료를 모으고, 큐브 펫과 함께 보물 쿡 주방에서 요리를 완성해 해골 군주에게 돌려주자!'
  ];
  const CHAPTERS = [
    {
      id: 1, name: '1장 · 마을 광장', zone: 'village', icon: '🌼',
      intro: '주민 미나가 첫 큐브 펫을 부탁했어요. 해골을 진정시켜 귀여운 큐브 펫으로 만들고, 도둑도 잡아 주세요!',
      steps: [
        { kind: 'capture', goal: 1, text: '해골 포획해 큐브 펫 얻기' },
        { kind: 'thief', goal: 1, text: '도둑 1번 체포하기' }
      ],
      clearText: '보물 쿡 광장에 맛있는 냄새가 돌기 시작했다! 요리사 그렌과 상인 노리스가 지켜보고 있다.',
      visual: null, fragment: false
    },
    {
      id: 2, name: '2장 · 속삭임 숲', zone: 'forest', icon: '🌲',
      intro: '양파 마법사가 속삭임 숲 깊은 곳에 황금 보물상자와 희귀 재료가 있다고 알려 줬어요.',
      steps: [
        { kind: 'captureForest', goal: 2, text: '숲의 해골 2마리 포획' },
        { kind: 'minigame', goal: 1, text: '미니게임 1번 도전' }
      ],
      clearText: '🌿 1번째 보물상자 회수! 광장에 꽃밭과 가로등이 밝혀지고 큐브 펫 일꾼들이 웃기 시작했다.',
      visual: 'flowers', fragment: true
    },
    {
      id: 3, name: '3장 · 달빛 연못', zone: 'pond', icon: '🌙',
      intro: '밤의 암상인이 달빛 연못에 대한 정보를 흘렸어요. 밤의 등불 디펜스를 버텨내고 펫과 재료를 모으세요!',
      steps: [
        { kind: 'defense', goal: 1, text: '밤 등불 디펜스 클리어' },
        { kind: 'fish', goal: 1, text: '달빛 연못에서 낚시 1번' }
      ],
      clearText: '🌙 2번째 보물상자 회수! 광장에 분수대와 축제 현수막이 세워지고 밤 시장이 열렸다.',
      visual: 'fountain', fragment: true
    },
    {
      id: 4, name: '4장 · 해골 군주 언덕', zone: 'ruins', icon: '💀',
      intro: '황혼 묘지의 해골 군주가 길을 막고 있어요. 재료를 모아 요리하고 3번째 보물상자를 되찾으세요!',
      steps: [
        { kind: 'kill', goal: 12, text: '해골 12마리 처치' },
        { kind: 'craft', goal: 1, text: '보물 쿡 주방에서 요리 1번' }
      ],
      clearText: '💀 3번째 보물상자 회수! 이제 해골 군주에게 보물 쿡 요리를 대접할 준비가 됐다. 트로피실도 완성!',
      visual: 'golden', fragment: true
    },
    {
      id: 5, name: '최종장 · 해골 군주의 밤', zone: 'village', icon: '👑',
      intro: '모든 보물상자가 모였다. 밤이 되면 해골 군주가 다시 찾아온다… 그런데 어딘가 이상하다?',
      steps: [
        { kind: 'dragon', goal: 1, text: '해골 군주와 화해하기' }
      ],
      clearText: '✨ 반전! 해골 군주는 사실 배가 고파서 보물과 요리를 훔쳐 간 대식가였다! 이제 밤마다 보물 쿡 광장에 찾아와 요리를 먹고 마을을 지켜주는 단골 손님이 되었다.',
      visual: 'lantern', fragment: false, final: true
    }
  ];
  const DRAGON_REVEAL = {
    name: '해골 군주 · 대식가',
    text: '해골 군주는 사나운 악당이 아니었다!\n"크윽… 배가 고팠을 뿐인데… 요리 냄새가 너무 좋아서…"\n보물을 훔쳐 간 것도 사실은 요리 냄비와 식재료를 모으던 중이었다. 화해하고 포획하면 밤마다 보물 쿡 광장을 지켜주는 수호 해골 군주가 된다!',
    relax: '👑 해골 군주와 화해 성공! 이제 밤마다 보물 쿡 광장의 단골 손님이 된다!'
  };
  const NPC = {
    onion: {
      name: '양파 마법사', icon: '🧅',
      cries: [
        '"크흑… 마법을 쓰려고 하면 양파 생각에 눈물이 나…"',
        '"어쩌면 좋지… 불꽃 마법을 외웠는데 눈물에 꺼져버렸어 ㅠㅠ"',
        '"내 마법의 비밀은…. 절대 울지 않는 것이다. 근데 이미 울고 있지."'
      ],
      helpText: '"내 눈물을 닦아 주겠나? 대신 내 비장의 「황금 부적 레시피」를 전수하지!"',
      thanks: '🧅 양파 마법사가 눈물을 닦고 황금 부적 레시피를 전수했다! 제작 탭에서 만들 수 있어요.'
    },
    thief: {
      name: '도둑', icon: '🦹',
      caughtLines: [
        '"히잉… 실은 굶주린 아기 몬스터들 먹이려고 그랬어요…"',
        '"이번엔 진짜 반성할게요! 한 번만 더 믿어 주세요!"',
        '"3번이나 잡히니 창피하네… 형님! 일꾼 관리인 시켜 주세요!"'
      ],
      reformed: '🦹 도둑이 개과천선해 마을 일꾼 관리인이 되었다! 텃밭과 마당 일꾼을 도와줄 거예요.'
    },
    rival: {
      smith: '대장장이 그렌', merchant: '상인 노리스',
      lines: [
        { smith: '"흥! 노리스, 이 검 좀 봐라! 강화 한 번에 벌써 은빛이 도네!"', merchant: '"그까짓 검보다 내 물약이 더 잘 팔린다~ 그렌은 아직 맛도 안 봤지?"' },
        { smith: '"젠장, 놈의 상점 간판이 내 대장간보다 커졌어!"', merchant: '"장사란 원래 이런 거야~ 그렌, 강화 실패하면 내가 할인해 줄게!"' },
        { smith: '"봐라! 황금빛 오라가 번쩍인다!"', merchant: '"흥, 내 손님들이 다 저 검 산다더라! …조금만 싸게 팔아!"' },
        { smith: '"전설의 경지다! 불꽃이 검을 감쌌어!"', merchant: '"…인정. 그 검은 내가 봐도 예쁘다."' }
      ]
    },
    nightMerchant: {
      name: '밤의 암상인', icon: '🕯️',
      secretHint: '"히히… 사실 내 정체는 전설의 모험가였지. 조각을 2개 이상 모았다면… 내 전설 무기를 넘겨주마."',
      legendName: '달빛 등불 검', legendId: 'legend_sword',
      unlockText: '🕯️ 밤의 암상인의 정체는 전설의 모험가! 전설 무기 「달빛 등불 검」을 해금했다!'
    }
  };
  const EVENTS = [
    { id: 'meteor', name: '황금 별똥별', icon: '🌠', text: '🌠 황금 별똥별이 떨어졌다! 빛나는 곳을 찾아가 보상 획득!', dur: 35 },
    { id: 'thiefSwarm', name: '도둑 떼', icon: '🦹', text: '🦹 도둑 떼가 마을을 습격했다! 모두 체포하라!', dur: 30 },
    { id: 'rainbow', name: '무지개 안개', icon: '🌈', text: '🌈 무지개 안개가 마을을 감쌌다! 30초 동안 Shiny 출현 ×5!', dur: 30 }
  ];
  const EGGS = [
    { id: 'normal', name: '일반 알', chance: 0.60, color: '#e8e2d2', stars: 1, minLvl: 1 },
    { id: 'high', name: '고급 알', chance: 0.27, color: '#8fd8ff', stars: 2, minLvl: 1 },
    { id: 'rare', name: '희귀 알', chance: 0.10, color: '#c08cff', stars: 3, minLvl: 2 },
    { id: 'legend', name: '전설 알', chance: 0.008, color: '#ffd45e', stars: 4, minLvl: 3 },
    { id: 'mythic', name: '신화 알', chance: 0.002, color: '#ff6a8a', stars: 5, minLvl: 4 }
  ];
  const WEAPON_NAMES = ['수련생의', '은빛', '은빛 각성', '푸른 달', '황금', '황금 폭풍', '성수', '화염', '뇌전', '전설'];
  return { TITLE, PROLOGUE, CHAPTERS, DRAGON_REVEAL, NPC, EVENTS, EGGS, WEAPON_NAMES };
})();
