# 사운드 출처 및 라이선스 (전부 CC0 1.0 퍼블릭 도메인)

게임 `몽글 용사단`(fantasy-3d-world)에 사용된 모든 배경음악과 효과음은
**CC0 1.0 Universal (퍼블릭 도메인 헌납)** 라이선스 음원입니다. 출처 표기는 법적 의무가 아니지만 감사의 뜻으로 남깁니다.

## 배경음악 (BGM)

| 파일 | 곡 / 작곡 | 출처 | 라이선스 |
|---|---|---|---|
| `bgm-village.mp3` | **Town Theme RPG** — cynicmusic | OpenGameArt.org (`cynicmusic-town-theme-rpg` 음원, 128kbps MP3) | CC0 |
| `bgm-mystic.ogg` | **Mystical RPG Maker Town Theme** — symphony | OpenGameArt.org | CC0 |

낮·노을에는 `bgm-village.mp3`, 밤에는 `bgm-mystic.ogg`로 크로스페이드되며 재생됩니다.
음원 로드에 실패하면 WebAudio 사인/트라이앵글 + 노이즈 + 리버브 합성으로 자동 대체됩니다.

## 효과음 (SFX)

| 접두어 | 파일 | 원본 팩 | 원작자 | 라이선스 |
|---|---|---|---|---|
| `sfx-swing-*`, `sfx-hit-*`, `sfx-crit-1`, `sfx-metal-1`, `sfx-hurt-*`, `sfx-land-1`, `sfx-wood-1`, `sfx-roll-1`, `sfx-jump-1`, `sfx-step-*`, `sfx-mhurt-*`, `sfx-mdie-*`, `sfx-roar-*`, `sfx-coin-*`, `sfx-gem-*`, `sfx-spell-1`, `sfx-click-1` | `.ogg` | **80-CC0-RPG-SFX** (rubberduck) + **Kenney Impact / RPG Audio** (CC0) | rubberduck, Kenney (kenney.nl) | CC0 |

원본 다운로드 경로(빌드 시 1회):
- `https://opengameart.org/sites/default/files/80-CC0-RPG-SFX_0.zip` (rubberduck, CC0)
- `https://raw.githubusercontent.com/lavenderdotpet/CC0-Public-Domain-Sounds/main/...` (Kenney CC0 미러)

## 라이브러리

- three.js r149 — MIT License (`lib/three.min.js`, `lib/GLTFLoader.js`, `lib/SkeletonUtils.js`)
- PeerJS 1.5.4 — MIT License (`lib/peerjs.min.js`) · 시그널링: PeerJS 공개 클라우드
