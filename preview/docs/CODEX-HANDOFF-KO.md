# CUBE PET LAND — Codex 개발 인계 (P1-08)
기준: https://github.com/scbaek-bit/fantasy-3d-world
원본 기준 SHA: e5851369a64db2f532a14573ecfbb89abf3e5395. 기존 원본 원격 저장소 수정 없음.
이 ZIP의 누적 패치는 위 기준에서 P0~P1-08 작업 전체를 복원한다. 이미 P1-07까지 적용된 환경이면 P1-08 incremental.patch만 적용한다. 두 패치를 동시에 적용하지 않는다.
새 작업 브랜치에서 먼저 `git status` / `git log` / 기준 SHA 확인. 원본 HEAD가 달라졌으면 충돌 및 작업 차이를 검토한다. 원본 기준에 누적 패치를 적용하는 예시:
```sh
git switch -c dev/cpl-foundation e5851369a64db2f532a14573ecfbb89abf3e5395
git apply --check /path/to/CUBE-PET-LAND-P1-08.patch
git apply /path/to/CUBE-PET-LAND-P1-08.patch
```
작업 파일 및 AGENTS.md 확인 후 개발을 이어간다. 임의 push/merge/배포 금지.
## P1-08
- 승인된 캐릭터 선택의 세부 보정: 시작 화면 CTA 반투명, 이름 입력 폭/높이/스크롤 여백, 중복 확인 및 기본 색상 글자 한 줄. 기존 3개 스타터와 저장된 12직업 유지.
- 닉네임: 실제 서버 전역 registry 없음. 입력 형식, 직접 연결되어 수신된 PeerJS 이름만 확인. 같은 방의 모든 구성원이나 전체 서버의 유일성을 보장하지 않는다. 시작/변경 확정 전에 검사 상태 유효성 검증. 오프라인으로 플레이 허용. 변경권 소비 전 차단.
- 첫 오리지널 2D 아이템 일러스트 16종 투명 WebP, 256px. assets/items/p1/manifest.json. art-only이며 새 재화/아이템 효과/등급/드롭/3D 메시를 구현한 것은 아님. 기존 데이터 ID에 검토 후 매핑. 세 직업의 실제 무기 타입(철검/목제 석궁/마법봉) 우선 사용.
- 기존 리소스와 UI 이미지, 캐릭터가 기준. 시각 승인 후 아이콘 레지스트리에 연결; 물약/토큰 등 미구현 데이터는 임의로 추가하지 않는다.
## 다음 개발 (사용자가 원하는 순서)
1. 본게임 HUD·퀵슬롯과 실제 필드 기본 공격 수직 슬라이스: 세 직업 각 준비/발사/접촉/피격/회복, 실제 검날 궤적·석궁 투사체 및 충돌·마법탄, 기존 데이터 유지, 입력 버퍼/회피/사운드/히트스톱·진동 설정.
2. 장비 및 아이템 중앙 registry/인벤토리·장착 및 희귀도, 기존 세이브 마이그레이션. 3D/2D 대응. 현재 16종 후보를 연결. 거래소/서버 이전은 경제 검증 후.
3. 신규 보스의 명확한 행동·패턴·예고·약점·드롭과 실제 3D 리그. 남겨 둔 9직업은 적/NPC 후보로 조사하고 기존 플레이어 세이브 유지.
4. 미니게임 14종 중앙 시작/결과/보상/세션, 본게임 연결 및 이벤트 유머. 2D 캐릭터 레이어/본/IK 실험 후 품질 검증. 아트는 동일 세계 스타일, 규칙은 장르에 맞춰 유지.
5. 스토리/시네마틱/월드/경제/밸런스 시뮬레이션/성능. 온라인 전역닉네임·거래소·파티 전 서버 권위, 검증·재접속·idempotency·악용 방지.
## 테스트
```sh
node tests/p0-regression.mjs
node tests/p1-regression.mjs
node tests/creator-regression.mjs
node tests/front-door-regression.mjs
node tests/fullscreen-regression.cjs
node tests/starter-cloth-regression.cjs
node tests/starter-rig-regression.cjs
```
브라우저 실제 WebGL/모바일 화면과 사운드·전투 감각 QA는 별도. 테스트 UI fixture는 본게임이 아님. docs/DEVELOPMENT-THREAD-KO.md 및 AGENTS.md 우선 준수.

## P1-09 추가 인계
최신 누적 패치는 CUBE-PET-LAND-P1-09.patch. P1-08만 적용했으면 P1-09-incremental.patch 사용. 두 패치 동시 적용 금지. 팔레트 17선택(기본 포함), 랜덤, 기존 인덱스/변경권 유지. 장비 24종 아트 후보 확인. 다음: 부위별 UV/메시 마스크, 본게임 HUD 및 공격 타임라인, 실제 아이템 registry·3D 대응.

## P1-10
최신 누적 패치 CUBE-PET-LAND-P1-10.patch. P1-09에만 incremental.patch 적용. 전투 필드 3스타터는 starterFieldAction → 실제 애니메이션 release → swept projectile/area → W.resolveStarterImpact. legacy 전투 경로 보존. 스킬 6초, 한 시전 한 대상 한 번, 실제 접촉에서 XP/피드백. tests/starter-field-combat-regression.mjs, tests/starter-rig-regression.cjs. 다음: 실기기 HUD 및 3D 월드 벽/고저차 판정, 장비 registry/등급·보상 시뮬레이션, 보스/미니게임. 프레임 및 경제 수치 검증 없이 밸런스 확정 금지.
