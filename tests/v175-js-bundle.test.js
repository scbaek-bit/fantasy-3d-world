/* v175 병렬 3 — 런타임 JS 번들 대통합(113 → 36 <script>) + 성능 긴급 패치 검증
   A. index.html 런타임 <script> 113 → 36 (≤50) · 순서 100% 동일(번들 원본 펼침 = 기존 113 목록) · 삭제 원본 잔재 0
   B. 번들 무결성 — 내부 [i/n] 마커 순서 · 청크 sha256 · 번들 sha256/바이트 · 청크 경계 \n;\n · node --check PASS
   C. 단독 유지 계약 — 코어/동적주입(pop-text·aqua-traits)/v171·v173·v174 모듈 개별 유지 · v173/174 꼬리 순서 불변
   D. 성능 긴급 — 전 CSS backdrop-filter 전부 none · blur( 0건 · arcade.js 프레임당 setPixelRatio 강제 상향 제거 · survival mid 안드로이드 DPR 1.5 상한
   실행: node tests/v175-js-bundle.test.js (순수 Node 정적 검증 · Playwright/Chromium/스크린샷 미사용) */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const P = (r) => path.join(ROOT, r);
const read = (r) => fs.readFileSync(P(r), 'utf8');
const sha256 = (s) => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
let PASS = 0, FAIL = 0; const FAILS = [];
function ok(name, cond, detail) {
  if (cond) { PASS++; console.log('  PASS', name); }
  else { FAIL++; FAILS.push(name + (detail === undefined ? '' : ' ' + JSON.stringify(detail))); console.log('  FAIL', name, detail === undefined ? '' : JSON.stringify(detail)); }
}
function section(t) { console.log('\n=== ' + t); }

/* 기준: ?v=179 (24a1b36) index.html 런타임 <script src> 113줄 (원래 순서 그대로) */
const BASELINE_113 = [
  "lib/three.min.js",
  "lib/GLTFLoader.js",
  "lib/SkeletonUtils.js",
  "lib/peerjs.min.js",
  "assets/kk-pack.js",
  "js/audio.js",
  "js/petland-sakuga-vfx.js",
  "js/petland-data.js",
  "js/petland-v170-active-mode.js",
  "js/petland-fullscreen.js",
  "js/petland-frontend.js",
  "js/petland-world.js",
  "js/petland-v121-monsters.js",
  "js/petland-lowspec.js",
  "js/petland-perf-hud.js",
  "js/petland-hero.js",
  "js/petland-dungeon.js",
  "js/petland-v153-mobile-perf.js",
  "js/petland-v153-perf-fixes.js",
  "js/petland-v153-kaykit-catalog.js",
  "js/petland-v153-world-hub.js",
  "js/petland-v153-kaykit-worlds.js",
  "js/petland-v153-wardrobe.js",
  "js/petland-v155-wardrobe-attach.js",
  "js/petland-arcade.js",
  "js/petland-ui.js",
  "js/petland-arcade-ui.js",
  "js/petland-v153-vs-classic.js",
  "js/petland-v153-match-tile-skins.js",
  "js/petland-v153-aqua-cafe-skins.js",
  "js/petland-life.js",
  "js/petland-v92.js",
  "js/petland-pop-text.js",
  "js/petland-match3.js",
  "js/petland-suika.js",
  "js/petland-mole.js",
  "js/petland-wild-v93.js",
  "js/petland-v93.js",
  "js/petland-v94.js",
  "js/petland-v95.js",
  "js/petland.js",
  "js/petland-v151-dungeon-ui.js",
  "js/petland-v96-core.js",
  "js/petland-v96-fx.js",
  "js/petland-v152-lowpoly-vfx.js",
  "js/petland-minigame-motion.js",
  "js/petland-v96-games-a.js",
  "js/petland-v96-games-b.js",
  "js/petland-match3-rescue.js",
  "js/petland-v96-meta.js",
  "js/petland-v96-codex.js",
  "js/petland-v96-boss.js",
  "js/petland-story-ai.js",
  "js/petland-v96-characters.js",
  "js/petland-cinematic.js",
  "js/petland-v96-onboarding.js",
  "js/petland-v96-title.js",
  "js/petland-v98-hub.js",
  "js/petland-v100.js",
  "js/petland-v101-games.js",
  "js/petland-v101.js",
  "js/petland-content.js",
  "js/petland-campaign.js",
  "js/petland-v106-games.js",
  "js/petland-v108-aqua3d.js",
  "js/petland-v168-aqua-roblox.js",
  "js/petland-v105.js",
  "js/petland-wss-mp.js",
  "js/petland-v107.js",
  "js/petland-v110.js",
  "js/petland-haptics.js",
  "js/petland-onboarding.js",
  "js/petland-retention.js",
  "js/petland-ranking.js",
  "js/petland-arcade-park.js",
  "js/petland-v114-wire.js",
  "js/petland-v118-hud.js",
  "js/petland-v119-hud.js",
  "js/petland-v121-ui.js",
  "js/petland-v124-chibi.js",
  "js/petland-v125-hud.js",
  "js/petland-v134-weapons3d.js",
  "js/petland-v143-vfx.js",
  "js/petland-v144-true3d-vfx.js",
  "js/petland-v148-ult-cinema.js",
  "js/petland-v143-skills.js",
  "js/petland-v169-genshin-hud.js",
  "js/petland-v143-story.js",
  "js/petland-v143-opening.js",
  "js/petland-v144-survival-evo.js",
  "js/petland-v145-title-emblem.js",
  "js/petland-v161-house-interior.js",
  "js/petland-v152-safezone-bgm.js",
  "js/petland-v163-chest-rush-themes.js",
  "js/petland-v163-juice-pack.js",
  "js/petland-cafe-3d.js",
  "js/petland-v152-dungeon-entrance.js",
  "js/petland-v152-sfx-juice.js",
  "js/petland-v152-village-expand.js",
  "js/petland-v152-myhome-visit.js",
  "js/petland-v152-lastwar.js",
  "js/petland-v152-fun-loop.js",
  "js/petland-v152-landscape.js",
  "js/petland-v161-char-anims.js",
  "js/petland-v161-skill-icons.js",
  "js/petland-v163-village-life.js",
  "js/petland-v171-field-life.js",
  "js/petland-v173-zones.js",
  "js/petland-v174-zones-fp.js",
  "js/petland-v174-zones-meadow.js",
  "js/petland-v173-avatar.js",
  "js/petland-v173-quest-tame.js",
  "js/petland-v174-zones-ruins.js"
];
const NEW_SCRIPTS = [
  "lib/three.min.js",
  "lib/GLTFLoader.js",
  "lib/SkeletonUtils.js",
  "lib/peerjs.min.js",
  "assets/kk-pack.js",
  "js/audio.js",
  "js/petland-sakuga-vfx.js",
  "js/petland-data.js",
  "js/bundle-v170-shell.js",
  "js/petland-world.js",
  "js/bundle-v121-perf.js",
  "js/petland-hero.js",
  "js/petland-dungeon.js",
  "js/bundle-v153-155-world.js",
  "js/petland-arcade.js",
  "js/petland-ui.js",
  "js/petland-arcade-ui.js",
  "js/bundle-v92-153-legacy.js",
  "js/petland-pop-text.js",
  "js/bundle-minigames-v92-151.js",
  "js/bundle-v96-mega.js",
  "js/bundle-v98-101-hub.js",
  "js/petland-v106-games.js",
  "js/petland-v108-aqua3d.js",
  "js/bundle-v105-168-systems.js",
  "js/bundle-v114-125-hud.js",
  "js/bundle-v134-163-fx.js",
  "js/petland-cafe-3d.js",
  "js/bundle-v152-163-field.js",
  "js/petland-v171-field-life.js",
  "js/petland-v173-zones.js",
  "js/petland-v174-zones-fp.js",
  "js/petland-v174-zones-meadow.js",
  "js/petland-v173-avatar.js",
  "js/petland-v173-quest-tame.js",
  "js/petland-v174-zones-ruins.js"
];
const BUNDLES = {
  "js/bundle-v170-shell.js": {
    "bytes": 20068,
    "sha256": "df28e5ce14d84dac2482b0597019fb13c22251616bb456c0e711abb5f761558d",
    "sources": [
      "petland-v170-active-mode.js",
      "petland-fullscreen.js",
      "petland-frontend.js"
    ],
    "sourcePaths": [
      "js/petland-v170-active-mode.js",
      "js/petland-fullscreen.js",
      "js/petland-frontend.js"
    ],
    "chunks": [
      "aaaa096065bf5081502146bb6555dc62b26bfcea9d01fb750aba6c0e5e5dc271",
      "d6d1eb521cf2743db043ceb978a8a8b094d9490a28cd338af8e8bb801a366c16",
      "157460ac00b27d671acb0366fbe6a640f0f5937af10e44fa72c3fbd59deb690e"
    ]
  },
  "js/bundle-v121-perf.js": {
    "bytes": 102447,
    "sha256": "4556dbef5b13b2cbcd0e425129ea4895131907b66c490187593321b2a85330b8",
    "sources": [
      "petland-v121-monsters.js",
      "petland-lowspec.js",
      "petland-perf-hud.js"
    ],
    "sourcePaths": [
      "js/petland-v121-monsters.js",
      "js/petland-lowspec.js",
      "js/petland-perf-hud.js"
    ],
    "chunks": [
      "f684fc0d2d567c00170dd95bb9cf52bf71df13b936851e508f4e62d4330b972b",
      "79c3e8d0dd429975dbf54cc1f4e094f9909e94ea412e33ad6e78467334808204",
      "77828e7503293a0db7f96d15733e0483566bfcb8910ddc26df79fc0b3d165ce7"
    ]
  },
  "js/bundle-v153-155-world.js": {
    "bytes": 291322,
    "sha256": "094ebe1277567ac6b37d658608e1dfd2712a511bdd49b538e273591689ba958e",
    "sources": [
      "petland-v153-mobile-perf.js",
      "petland-v153-perf-fixes.js",
      "petland-v153-kaykit-catalog.js",
      "petland-v153-world-hub.js",
      "petland-v153-kaykit-worlds.js",
      "petland-v153-wardrobe.js",
      "petland-v155-wardrobe-attach.js"
    ],
    "sourcePaths": [
      "js/petland-v153-mobile-perf.js",
      "js/petland-v153-perf-fixes.js",
      "js/petland-v153-kaykit-catalog.js",
      "js/petland-v153-world-hub.js",
      "js/petland-v153-kaykit-worlds.js",
      "js/petland-v153-wardrobe.js",
      "js/petland-v155-wardrobe-attach.js"
    ],
    "chunks": [
      "b8cedb863a74d6d9fb8dd3ba8c8da8326abc1151f065cf26db39b4cefcce9966",
      "97cc8a1031149bfbffe39678d64a8460504092a6d7262740dd82da113449e4d2",
      "752012c6dba61e95867f858308f95f162824144b8be87f432d723218318f3eb3",
      "0a577a709cb2eb6511da0e9e3979d50f4ae346cee3133503a893d29a495f35b4",
      "e434e6a3dbe34d376cee5d56e4c066d77f725f5c55c9c5730e3ee7e8e7fbde4e",
      "6125bb75f784d65616ea6988ba06b094ced3111bcd9a558e6da0be1090ae88b1",
      "ac219b8f243b639813d2410d8cebc2d07edd0e3cf985bd51d19d9f166b23bd67"
    ]
  },
  "js/bundle-v92-153-legacy.js": {
    "bytes": 315933,
    "sha256": "0528d552421932132fea64defb0010751640572dfa6cad0c9686f57bffc3fe00",
    "sources": [
      "petland-v153-vs-classic.js",
      "petland-v153-match-tile-skins.js",
      "petland-v153-aqua-cafe-skins.js",
      "petland-life.js",
      "petland-v92.js"
    ],
    "sourcePaths": [
      "js/petland-v153-vs-classic.js",
      "js/petland-v153-match-tile-skins.js",
      "js/petland-v153-aqua-cafe-skins.js",
      "js/petland-life.js",
      "js/petland-v92.js"
    ],
    "chunks": [
      "78cd46c48728ac6a3aa257ffb0f94ac0e8e13ce59b4ad64273c96762f8f6370e",
      "e6944390bfeee754ab7c2d50cb35d707435b71e817a56dc9dd727ce0f79d46db",
      "e33fcb9bc49c5b023120048c077689a374af0b74ba9ced122af1b66bec7a3999",
      "cbb9b4220a21155848a937772917be559c2b01cdd33cdf1493c992971eebeed8",
      "fb3a13efb79f5c87ac3f4dcdbaa1407f2e1368e26354b23470cd82d250a14b59"
    ]
  },
  "js/bundle-minigames-v92-151.js": {
    "bytes": 519352,
    "sha256": "cbaf2a4fa56f36750f7dc6838f552fc6712a5b05cbc4be9ead889e6890f28da6",
    "sources": [
      "petland-match3.js",
      "petland-suika.js",
      "petland-mole.js",
      "petland-wild-v93.js",
      "petland-v93.js",
      "petland-v94.js",
      "petland-v95.js",
      "petland.js",
      "petland-v151-dungeon-ui.js"
    ],
    "sourcePaths": [
      "js/petland-match3.js",
      "js/petland-suika.js",
      "js/petland-mole.js",
      "js/petland-wild-v93.js",
      "js/petland-v93.js",
      "js/petland-v94.js",
      "js/petland-v95.js",
      "js/petland.js",
      "js/petland-v151-dungeon-ui.js"
    ],
    "chunks": [
      "364a54ff1b2307aa81688b32e70040f9e7791c673fdeabfdbb0a63c0a96eb069",
      "0aba583a02ef0a7d48edff985fef18b46dd46b8c083cb93adbe9d1b7eb86435b",
      "6edabc2f5a60b3595702495449fda8b48bead82a20d95a6740d4b02890ad048b",
      "16ef62bc42050484d2c43bc773c0af4bd859ead5dcbf649d003054e024b21304",
      "0e0627c0bc15d08bd5dd26f1544f0a18e66ab55ec8f29cf6550a1a686466f084",
      "a248e2850e8ac99c798c1d58987127cc59f6af9c79c9bc5631fac32bba7eac77",
      "fdd4c9e620a51352bc7c00568490deaa94071c670245613e5c31deed983243f8",
      "0f3bf30995c075ec1b35b70aaf66bbce982140a2c37ff26d51a99e8f7565d900",
      "3553b47679b9c46f6f23d6dc53534eba493d8541b34b5950f7d59e4959e8184a"
    ]
  },
  "js/bundle-v96-mega.js": {
    "bytes": 570601,
    "sha256": "d16866fde956fcfe29e924ebca7fb56c0cf56d788e2ddfda7eefbdcee6ab9677",
    "sources": [
      "petland-v96-core.js",
      "petland-v96-fx.js",
      "petland-v152-lowpoly-vfx.js",
      "petland-minigame-motion.js",
      "petland-v96-games-a.js",
      "petland-v96-games-b.js",
      "petland-match3-rescue.js",
      "petland-v96-meta.js",
      "petland-v96-codex.js",
      "petland-v96-boss.js",
      "petland-story-ai.js",
      "petland-v96-characters.js",
      "petland-cinematic.js",
      "petland-v96-onboarding.js",
      "petland-v96-title.js"
    ],
    "sourcePaths": [
      "js/petland-v96-core.js",
      "js/petland-v96-fx.js",
      "js/petland-v152-lowpoly-vfx.js",
      "js/petland-minigame-motion.js",
      "js/petland-v96-games-a.js",
      "js/petland-v96-games-b.js",
      "js/petland-match3-rescue.js",
      "js/petland-v96-meta.js",
      "js/petland-v96-codex.js",
      "js/petland-v96-boss.js",
      "js/petland-story-ai.js",
      "js/petland-v96-characters.js",
      "js/petland-cinematic.js",
      "js/petland-v96-onboarding.js",
      "js/petland-v96-title.js"
    ],
    "chunks": [
      "ebbd520667ed200dd06689f15f0cd944805095f722cc4a4f19a1fe4fcc13ae8e",
      "39c900bd6d54424b2b8f983e64cc71892d29b2efe7e28464a91ef4f580a29fb6",
      "dd804489aece375110d8aec5fa6ba6ffd86bb3cd3824a1060a9d7b7d58826161",
      "29d3cc24e76a8ad7b4da706e61a19df374ff19d67f6570cda58abafad41e3001",
      "0311e0c08927642db062ab9d5bbe38581476036807e1bab4ea411784692c30be",
      "21741871df525f743a812de3a8fe5833a4cbdb48f382b056d8dafde444e03cb2",
      "4dc177c922ff3d1ce386d4d596d3a46158c5f245fa46c9e0b5fb69ebd9103139",
      "5c4038ad1af99a35650d743e679c18f7d8235b456191c9d65b498a096919e6f8",
      "119fe3f817db6b3262124de7cf182c1a8279e6e9e223bf7d3674e590fa52abe7",
      "5739852e209d4d7b83bd93b863f86d7e957a2795df09b554e81881721a5ce397",
      "2caffe3d401a32fe1a97c9b72738ffc345d0ea3ccc2baf37d5db5eb0eeb9c63c",
      "d42d77fccf3d2343f01e0d34198bbde622707e816137b8e56fc04c75c29d1ac3",
      "3335a012041370dfb6e6eb5ec8f16463a388d6427306e7950697241369f56b1b",
      "aa0c0609edc04b0750fb75da89be007e1d1a811c676c4ba769eaa3f5c6494591",
      "5b031d8f1d346a503bc0e0c4f6ad016f0ffc85b77bcdfa7a84d2e632e47d40a5"
    ]
  },
  "js/bundle-v98-101-hub.js": {
    "bytes": 271695,
    "sha256": "6502e135e79c24dc67d8358655bc7b39e72de804cdbbf8a1c371034f3f62cac3",
    "sources": [
      "petland-v98-hub.js",
      "petland-v100.js",
      "petland-v101-games.js",
      "petland-v101.js",
      "petland-content.js",
      "petland-campaign.js"
    ],
    "sourcePaths": [
      "js/petland-v98-hub.js",
      "js/petland-v100.js",
      "js/petland-v101-games.js",
      "js/petland-v101.js",
      "js/petland-content.js",
      "js/petland-campaign.js"
    ],
    "chunks": [
      "8505cf3b4e867dc064a1ade0b076869f5fe55341989201358df1077ac3a88fa0",
      "cbea40fb2aebd3bc96d7a1328b5e80673b388245c5a91b4466e60e70706b5e84",
      "40e135700b1e9abedd6b946e4de278f7c6af0a6d8962ee3fc7f356afdb4ba806",
      "2d7747f42394ffafa73392179f156b6d8bd68b9c22731217442634f700ec440c",
      "32e887afaa4305da16c3503166758f8b4177a14fc106b341e4d950358c623e0d",
      "c0f015d172c9caf56d2310eb3c6f7ead0a540cc951e2f683ab4ea61e197f1d96"
    ]
  },
  "js/bundle-v105-168-systems.js": {
    "bytes": 442627,
    "sha256": "4124cfb1672a1b24a34d85b7e4532b8f27df1bc68f8138d62b797507c1640686",
    "sources": [
      "petland-v168-aqua-roblox.js",
      "petland-v105.js",
      "petland-wss-mp.js",
      "petland-v107.js",
      "petland-v110.js",
      "petland-haptics.js",
      "petland-onboarding.js",
      "petland-retention.js",
      "petland-ranking.js",
      "petland-arcade-park.js"
    ],
    "sourcePaths": [
      "js/petland-v168-aqua-roblox.js",
      "js/petland-v105.js",
      "js/petland-wss-mp.js",
      "js/petland-v107.js",
      "js/petland-v110.js",
      "js/petland-haptics.js",
      "js/petland-onboarding.js",
      "js/petland-retention.js",
      "js/petland-ranking.js",
      "js/petland-arcade-park.js"
    ],
    "chunks": [
      "d5972c61defd4b49a74a68366f0ef750c5c9ccba45dae7c2755c2da125382cfe",
      "0f2f197ba55eadc7eee2e03390b21d72af1fafe9497db2a30383a1f503d92091",
      "e96e35cce5109250af2df85b2d2c6bd1dcd3d12774374bf3153ec4c4bd7db1ae",
      "db7273c612bfaeaa6bf59c0c08c6ba4bdf7ceb1bd797c8a93d93954d88fe9afd",
      "b6b31a1fba4fe1c9c14843c2c81c394e80497bbb8ec42eb6a279aa6619001d75",
      "af703d051871892d5f13ee77946de33bfcbc5b02c60769a89c6eacccf7bc393c",
      "c8537736ded754c22b6c84a98623872feb58e3916accb37af2a8cb9758b4b06f",
      "1780830d45ae8a51e8da8241512e152de827794c54c5b71f900b8f8b8d81ea9f",
      "0fa5d428747657aac2a5bd8333154c9852555b26c5c67188622e8ded5b7da312",
      "2c070f52673f786b152027e140b7d2464011cccd2edc904ccd3e788024c59306"
    ]
  },
  "js/bundle-v114-125-hud.js": {
    "bytes": 25553,
    "sha256": "4b547e4a505673ec4c32b014f0c881cac6058f6ae23fbf6d744065879f4aae4d",
    "sources": [
      "petland-v114-wire.js",
      "petland-v118-hud.js",
      "petland-v119-hud.js",
      "petland-v121-ui.js",
      "petland-v124-chibi.js",
      "petland-v125-hud.js"
    ],
    "sourcePaths": [
      "js/petland-v114-wire.js",
      "js/petland-v118-hud.js",
      "js/petland-v119-hud.js",
      "js/petland-v121-ui.js",
      "js/petland-v124-chibi.js",
      "js/petland-v125-hud.js"
    ],
    "chunks": [
      "9ace1ca07fb3ccbdccab13b5a13fbb062d0fd99b41e9d2bc9d2b8f0c77b6231d",
      "feff9be943df6cf464aaabd282ae42920605438e04e886977f8af3da6b723cc7",
      "b3657d66d5678d8eebca809a2b57e221cb4ad45088508281ead144d122feeb8c",
      "8492d0ae1414c1d5906ee5b26bd6e0d415b5eac57aaccbe16bddeddc533d0824",
      "297d1c31aa751753d2fcfc25f17b748c46a11abda79da8853e7d3515caf8d171",
      "58128aeca3aae7907c3891cc4e6278f5eff913abc734e0ec9eff80bedebc403d"
    ]
  },
  "js/bundle-v134-163-fx.js": {
    "bytes": 477286,
    "sha256": "33c97314ed3b11fc75486f0aab8b168da2ced9fd8f086a579f60761ee8e8eb06",
    "sources": [
      "petland-v134-weapons3d.js",
      "petland-v143-vfx.js",
      "petland-v144-true3d-vfx.js",
      "petland-v148-ult-cinema.js",
      "petland-v143-skills.js",
      "petland-v169-genshin-hud.js",
      "petland-v143-story.js",
      "petland-v143-opening.js",
      "petland-v144-survival-evo.js",
      "petland-v145-title-emblem.js",
      "petland-v161-house-interior.js",
      "petland-v152-safezone-bgm.js",
      "petland-v163-chest-rush-themes.js",
      "petland-v163-juice-pack.js"
    ],
    "sourcePaths": [
      "js/petland-v134-weapons3d.js",
      "js/petland-v143-vfx.js",
      "js/petland-v144-true3d-vfx.js",
      "js/petland-v148-ult-cinema.js",
      "js/petland-v143-skills.js",
      "js/petland-v169-genshin-hud.js",
      "js/petland-v143-story.js",
      "js/petland-v143-opening.js",
      "js/petland-v144-survival-evo.js",
      "js/petland-v145-title-emblem.js",
      "js/petland-v161-house-interior.js",
      "js/petland-v152-safezone-bgm.js",
      "js/petland-v163-chest-rush-themes.js",
      "js/petland-v163-juice-pack.js"
    ],
    "chunks": [
      "336cb5cb74d30ba39a5c6191ff538e7d933799a8d41a358dbc5e10a95d95217b",
      "cc8f17ff447017c89531f509fe840ffcc84c6440a8d9b43793a8d446a0280294",
      "5b85cba940feef6a109bc4b0b3b06730d65f83f8ec72bd74febc509812ed87e4",
      "c276381b2980b8c24a443770293725c759fd0c0cc47fa46116d7e8e194567df2",
      "5ef25136ab11b4f28b07fa652dcce92cbdd066dffc47739ee9c160a340a20b8a",
      "ebf070edb12c909ff81755b7545cd622aa781e8d46e7f42afc1dd2d7a9125a08",
      "da38a039c37d461b8466a7315dfd8055a3bc5bd0aa9319e1909c07eb5dce3b28",
      "15de7305bad7f0f21764e717107498056f03029b732f13a9489e95c3adfce4ec",
      "d270ad162bf32c49505735ea930413ed32b0a03b6b7b0d1a2ee82b00f98bd2a8",
      "5eb4dc5753bc72ae06b22414c4bf93f11f0845d66a087926a1a845c4b22c7809",
      "24f4f618dc86e9efb690f143ac14cdd1b0e73df766ac5b00f8e4140e472bbe6a",
      "16007587b7a8aba92c244a17eb6c2735325acbf9a005dc132e5114bf92ac26fa",
      "0435a27f7b94a787b6be736c0194b65a67af99430c85e0bda5a7728ef6f74781",
      "070d1e2476ce4b235cb8487221ad65fd801fe36484437322988830699b84fda0"
    ]
  },
  "js/bundle-v152-163-field.js": {
    "bytes": 554819,
    "sha256": "ca7133f75d04618dbcb90f81276ac8d5d3cbea49822ce22d89e24446d4942084",
    "sources": [
      "petland-v152-dungeon-entrance.js",
      "petland-v152-sfx-juice.js",
      "petland-v152-village-expand.js",
      "petland-v152-myhome-visit.js",
      "petland-v152-lastwar.js",
      "petland-v152-fun-loop.js",
      "petland-v152-landscape.js",
      "petland-v161-char-anims.js",
      "petland-v161-skill-icons.js",
      "petland-v163-village-life.js"
    ],
    "sourcePaths": [
      "js/petland-v152-dungeon-entrance.js",
      "js/petland-v152-sfx-juice.js",
      "js/petland-v152-village-expand.js",
      "js/petland-v152-myhome-visit.js",
      "js/petland-v152-lastwar.js",
      "js/petland-v152-fun-loop.js",
      "js/petland-v152-landscape.js",
      "js/petland-v161-char-anims.js",
      "js/petland-v161-skill-icons.js",
      "js/petland-v163-village-life.js"
    ],
    "chunks": [
      "008fd74a457ce0f899317b331e65836f5a0a3ca04567168f6ba33443cdd0becd",
      "b176ec8609fbae98d1dbaa69f0b34c7256836af54b6a14a9d9ad51770ca4d2b7",
      "f31a75f17aa42a6158a3931a808fab9eb30cd91ec7e0fba3c8cac663f4481e63",
      "3d2f4142d78de216042c502da3a8f9d6d2c545108d3555062486ea5ec8c96d1f",
      "4e4af46a33b6d5d6c90be70036c8c1be3275b81a2a80ac33e97e8ffbf3badebb",
      "ce6b3c48b65d5c1a0971afc83de29ad769eebac3c706931f9c2473f9df7d636d",
      "304f86e598adbbd28a822d22cf5bf6bdab921e6b1d3a029b2d39468b91381bd6",
      "843ee859feab036ca326f4b15f0b7c0894695ef47e861c86f5db1ef63e9b37e8",
      "df991fc83d65ac18285bbd712a4a10c1506f46db45912092716a39754c033975",
      "338d11c8163f097272e5fb645412f30e0beca383a0846058884ed7b20b1c01cc"
    ]
  }
};
const STANDALONE_JS = [
  'js/audio.js', 'js/petland-sakuga-vfx.js', 'js/petland-data.js', 'js/petland-world.js',
  'js/petland-hero.js', 'js/petland-dungeon.js', 'js/petland-arcade.js', 'js/petland-ui.js',
  'js/petland-arcade-ui.js', 'js/petland-pop-text.js', 'js/petland-v106-games.js', 'js/petland-v108-aqua3d.js',
  'js/petland-cafe-3d.js', 'js/petland-v171-field-life.js',
  'js/petland-v173-zones.js', 'js/petland-v174-zones-fp.js', 'js/petland-v174-zones-meadow.js',
  'js/petland-v173-avatar.js', 'js/petland-v173-quest-tame.js', 'js/petland-v174-zones-ruins.js',
];
const V173_174_MODULES = ['js/petland-v173-zones.js', 'js/petland-v174-zones-fp.js', 'js/petland-v174-zones-meadow.js',
  'js/petland-v173-avatar.js', 'js/petland-v173-quest-tame.js', 'js/petland-v174-zones-ruins.js'];

const HTML = read('index.html');
const SCRIPT_LINE_RE = /^<script src="([^"?]+)(\?v=179)?"><\/script>$/gm;
const LINES = [...HTML.matchAll(SCRIPT_LINE_RE)].map((m) => ({ line: m[0], src: m[1], q: m[2] || '' }));

/* ================================================================ [A] index.html <script> 113 → 36 */
section('[A] index.html 런타임 <script> 113 → 36 (≤50) · 순서 100% 동일 · 삭제 원본 잔재 0');
ok('index.html <script src> 수 = 36 (113 → 36, 목표 ≤50)', LINES.length === 36 && LINES.length <= 50, LINES.length);
ok('새 스크립트 순서 = NEW_SCRIPTS 36줄과 1:1', JSON.stringify(LINES.map((x) => x.src)) === JSON.stringify(NEW_SCRIPTS));
{
  const bmap = {}; for (const [b, v] of Object.entries(BUNDLES)) bmap[b] = v.sourcePaths;
  const expanded = [];
  for (const l of LINES) { const s = l.src; if (bmap[s]) expanded.push(...bmap[s]); else expanded.push(s); }
  const same = expanded.length === BASELINE_113.length && expanded.every((f, i) => f === BASELINE_113[i]);
  ok('펼친 순서 113파일 = 기존 ?v=179 로드 순서와 100% 일치(순서·중복·누락 0)', same,
    same ? undefined : { len: expanded.length, firstDiff: expanded.findIndex((f, i) => f !== BASELINE_113[i]) });
  ok('확장 113파일 중복 0', new Set(expanded).size === 113);
}
ok('모든 index 스크립트 파일 존재', LINES.every((l) => fs.existsSync(P(l.src))), LINES.filter((l) => !fs.existsSync(P(l.src))).map((x) => x.src));
ok('js/ 스크립트 전부 ?v=179 캐시버스터(로컬 lib/·assets/ 제외)', LINES.filter((l) => l.src.startsWith('js/')).every((l) => l.q === '?v=179'));
ok('삭제 원본 88파일 디스크에서 제거 · index 잔재 0', (() => {
  const merged = []; for (const v of Object.values(BUNDLES)) merged.push(...v.sourcePaths);
  const stillDisk = merged.filter((f) => fs.existsSync(P(f)));
  const stillHtml = merged.filter((f) => HTML.includes(f));
  return merged.length === 88 && stillDisk.length === 0 && stillHtml.length === 0;
})());
ok('js/ 파일 수 = 번들 11 + 단독 20 + 동적 1(aqua-traits) = 32', fs.readdirSync(P('js')).filter((f) => f.endsWith('.js')).length === 32, fs.readdirSync(P('js')).filter((f) => f.endsWith('.js')).length);
ok('v173/v174 모듈 6개 index에 정확히 1줄씩 · 개별 유지', V173_174_MODULES.every((f) => LINES.filter((l) => l.src === f).length === 1 && !Object.values(BUNDLES).some((v) => v.sourcePaths.includes(f))));
ok('v173/174 꼬리 순서 불변 — field-life → v173-zones → v174-zones-fp → v174-zones-meadow → v173-avatar → v173-quest-tame → v174-zones-ruins → </body>', (() => {
  const seg = ['js/petland-v171-field-life.js', 'js/petland-v173-zones.js', 'js/petland-v174-zones-fp.js', 'js/petland-v174-zones-meadow.js', 'js/petland-v173-avatar.js', 'js/petland-v173-quest-tame.js', 'js/petland-v174-zones-ruins.js'];
  let prev = -1;
  for (const f of seg) { const at = HTML.indexOf('src="' + f + '?v=179"'); if (at <= prev) return false; prev = at; }
  return prev < HTML.indexOf('</body>');
})());

/* ================================================================ [B] 번들 무결성 */
section('[B] 번들 무결성 — [i/n] 마커 · 청크 sha256 · 번들 sha256/바이트 · 경계 \\n;\\n · node --check');
{
  let totalBytes = 0, allCheck = true, checkErrs = [];
  for (const [b, v] of Object.entries(BUNDLES)) {
    const js = read(b); const buf = fs.readFileSync(P(b)); totalBytes += buf.length;
    ok(b + ' — 바이트 ' + v.bytes + ' · sha256 일치', buf.length === v.bytes && sha256(js) === v.sha256, { bytes: buf.length, sha: sha256(js).slice(0, 16) });
    const marks = [...js.matchAll(/^\/\* ─── \[(\d+)\/(\d+)\] ([^*]+?) ─── \*\/$/gm)].map((m) => [Number(m[1]), Number(m[2]), m[3].trim()]);
    const goodMark = marks.length === v.sources.length && marks.every((mk, i) => mk[0] === i + 1 && mk[1] === v.sources.length && mk[2] === v.sources[i]);
    ok(b + ' — [i/n] 마커 ' + v.sources.length + '개 순서 1:1', goodMark, marks.map((x) => x[2]));
    /* 청크 = 마커줄 + \n + 원본 + \n;\n (헤더 뒤 각 청크는 '\n' + 청크 로 이어 붙임) */
    let chunkOk = true, firstBad = -1; const parts = js.split(/\n(?=\/\* ─── \[\d+\/\d+\] )/);
    const body = parts.slice(1);
    for (let i = 0; i < body.length; i++) {
      if (sha256(body[i]) !== v.chunks[i]) { chunkOk = false; if (firstBad < 0) firstBad = i; }
    }
    ok(b + ' — 청크 ' + v.sources.length + '개 sha256 = 원본 그대로 + 경계 \\n;\\n', chunkOk && body.length === v.sources.length && /^\/\* ─── \[1\/\d+\] /.test(body[0] || ''), { body: body.length, firstBad });
    ok(b + ' — 청크 경계마다 \\n;\\n 구분자(총 ' + v.sources.length + '개)', (js.match(/\n;\n\n\/\* ─── \[/g) || []).length === v.sources.length - 1 && js.endsWith('\n;\n'));
    try { execFileSync(process.execPath, ['--check', P(b)], { stdio: 'pipe' }); }
    catch (e) { allCheck = false; checkErrs.push(b + ': ' + String(e.stderr || e).slice(0, 200)); }
  }
  ok('번들 11개 node --check 전부 PASS', allCheck, checkErrs);
  ok('번들 11개 총 바이트 = ' + totalBytes + ' (원본 88파일 + 마커/헤더)', totalBytes > 3000000 && totalBytes < 3600000, totalBytes);
}

/* ================================================================ [C] 단독 유지 계약 */
section('[C] 단독 유지 — 코어 20 · 동적 주입 2(pop-text·aqua-traits) · v173/174 6개 개별');
{
  ok('단독 유지 20개 index에 1줄씩 · 디스크 존재', STANDALONE_JS.every((f) => fs.existsSync(P(f)) && LINES.filter((l) => l.src === f).length === 1), STANDALONE_JS.filter((f) => !fs.existsSync(P(f))));
  ok('petland-pop-text.js 단독 유지 + JS 동적 주입 참조 유지', fs.existsSync(P('js/petland-pop-text.js')) && read('js/bundle-minigames-v92-151.js').includes("el.src = 'js/petland-pop-text.js'") );
  ok('petland-aqua-traits.js 단독 유지(index 미포함) + v108-aqua3d 동적 주입 참조 유지', fs.existsSync(P('js/petland-aqua-traits.js')) && !NEW_SCRIPTS.includes('js/petland-aqua-traits.js') && read('js/petland-v108-aqua3d.js').includes('js/petland-aqua-traits.js'));
  ok('petland-data.js 단독 유지(v173-avatar 테스트가 직접 read)', fs.existsSync(P('js/petland-data.js')) && NEW_SCRIPTS.includes('js/petland-data.js'));
  ok('docs/CLEANUP-PLAN-V175.md 기록 존재', fs.existsSync(P('docs/CLEANUP-PLAN-V175.md')));
}

/* ================================================================ [D] 성능 긴급 패치 */
section('[D] 성능 긴급 — CSS backdrop-filter blur 0 · blur( 0건 · arcade DPR 강제 상향 제거 · survival mid 안드로이드 1.5 캡');
{
  const cssFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith('.css'));
  let badDecl = [], blurRaw = 0, noneCount = 0;
  for (const f of cssFiles) {
    const s = read(f);
    blurRaw += (s.match(/blur\(/g) || []).length;
    const sc = s.replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of sc.matchAll(/(-webkit-)?backdrop-filter\s*:\s*([^;}]+)/g)) {
      const v = m[2].trim();
      if (/^none(\s*!\s*important)?$/.test(v)) noneCount++;
      else badDecl.push(f + ': ' + v.slice(0, 60));
    }
  }
  ok('전 CSS ' + cssFiles.length + '장 backdrop-filter 활성 선언 ' + noneCount + '개 전부 none (blur/var 잔재 0)', badDecl.length === 0 && noneCount > 500, badDecl.slice(0, 5));
  ok('전 CSS "blur(" 리터럴 0건 (주석 포함)', blurRaw === 0, blurRaw);
  const ARC = read('js/petland-arcade.js');
  ok('arcade.js — 프레임당 setPixelRatio(RUSH_V173_MIN_DPR) 강제 상향 가드 제거', !ARC.includes('setPixelRatio(RUSH_V173_MIN_DPR)'));
  ok('arcade.js — updateRush 에 setPixelRatio 호출 0 (lowspec DRS 와 충돌 0)', (() => {
    const i = ARC.indexOf('function updateRush('); const j = ARC.indexOf('function ', i + 30);
    const seg = ARC.slice(i, j > i ? j : i + 20000);
    return i > 0 && !/setPixelRatio\s*\(/.test(seg) && !/getPixelRatio\s*\(/.test(seg);
  })());
  ok('arcade.js — startRush DPR 하한 low·ultra 0 / 그 외 RUSH_V173_MIN_DPR', /W\.arcadeMinDpr = \(W\.quality === 'low' \|\| W\.quality === 'ultra'\) \? 0 : RUSH_V173_MIN_DPR/.test(ARC));
  ok('arcade.js — startSurvival 안드로이드 모바일 mid DPR 1.5 상한(Math.min(_dprRaw, 1.5))', /W\.quality === 'mid' && _andMob\) \? Math\.min\(_dprRaw, 1\.5\)/.test(ARC) && /\/Android\/i\.test\(_uaA\)/.test(ARC));
  try { execFileSync(process.execPath, ['--check', P('js/petland-arcade.js')], { stdio: 'pipe' }); ok('js/petland-arcade.js node --check PASS', true); }
  catch (e) { ok('js/petland-arcade.js node --check PASS', false, String(e.stderr || e).slice(0, 200)); }
}

console.log('\n==================================================');
console.log('v175-js-bundle  PASS ' + PASS + '  FAIL ' + FAIL);
if (FAIL) { console.log('FAILS:', FAILS); process.exit(1); }
console.log('RESULT: PASS (exit 0)');
