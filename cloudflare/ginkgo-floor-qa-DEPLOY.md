# Ginkgo + Floor QA 배포 안내 — 아직 배포하지 마세요

이 문서는 `ginkgo-floor-qa` 브랜치의 변경을 라이브에 올리는 절차입니다.
브랜치를 머지하거나 라이브에 배포하기 전에 아래 검증 단계를 순서대로 수행하세요.

## 0. 전제 — 라이브 소스가 무엇인지

- 라이브 소스는 `cloudflare/worker.js`이며, Cloudflare에서 내려받은 content/v2 번들입니다
  (Worker #239, 앱 v1.0.93, 2026-12-05 배포).
- `web/index.html`은 v1.0.0 스냅샷이라 라이브 소스가 아닙니다.
  `scripts/build_worker.py`는 보관된 초기 버전을 만들 뿐이므로 운영 배포에 쓰지 마세요.
- 이번 변경은 `cloudflare/ginkgo-floor-qa-20261211.js`라는 오버레이 패치 파일 하나에 들어 있습니다.
  게임 로직(점수·콤보·랭킹·D1)은 건드리지 않습니다. Floor의 축복 소모·왕 복귀는
  `FLOOR_PAGE` 문자열 안의 기존 함수(`spawnPawn`, `openCrownCell`)를 그대로 쓰는 작은 패치입니다.

## 1. 빌드 (배포 아님)

```bash
git checkout ginkgo-floor-qa
python scripts/build_ginkgo_floor_qa_worker.py
```

- 스크립트는 기준본 `cloudflare/worker.js`의 SHA-256을 먼저 확인합니다
  (`2d84aecd7769a614cc833ab1b46367fa39899c534de9bb14b61c98f17c8147df`).
  기준본이 다르면 중단됩니다.
- 결과물은 `cloudflare/production-ginkgo-floor-qa.js`입니다. 출력된 SHA-256을
  `deployments/potbreaker-production-20261211.json`에 새로 기록하세요.
  (이 브랜치에는 빌드 결과물을 커밋하지 않았습니다. 빌드한 사람이 직접 확인하고 기록합니다.)
- **순서 주의**: AdSense P0 브랜치(`adsense-p0-low-value-content`, v1.0.94)가 먼저
  배포됐다면, 이 스크립트의 기준본이 아니라 P0 배포본에 이 델타를 붙이세요.
  델타 파일 안의 마커 검사가 이중 적용을 막습니다. 그 경우 버전은 v1.0.95가 됩니다.
  P0가 아직 배포 전이면 이 브랜치가 v1.0.94가 될 수 있습니다. 버전은 업로드하는
  사람이 그때 결정하고 `/health` 응답으로 확인하세요.

## 2. 배포 전 검증 (스테이징/프리뷰 권장)

- 가능하다면 프로덕션 DB가 아닌 별도 환경(Worker Preview 또는 스테이징 Worker)에
  `production-ginkgo-floor-qa.js`를 먼저 올려 테스트하세요.
  프로덕션 D1(`POTBREAKER_DB`)에 테스트 랭킹 기록을 남기지 마세요.
- 이 브랜치의 테스트는 명세 테스트 12개 통과
  (`python -m unittest tests.test_ginkgo_floor_qa -v`, `node --check`)입니다.
  번들 자체를 실행한 테스트가 아니므로 라이브 환경 검증을 대신하지 않습니다.
- 스테이징에서 꼭 확인할 것:
  1. `/ginkgo`에서 잎 단계가 초록으로 보이고 익은 열매와 구분되는지
  2. 375px 폭에서 익은 열매의 점 표시가 보이는지
  3. `/floor`에서 세로 터치 화면에 가로 회전 안내가 뜨는지
  4. `/floor`에서 능력 버튼이 하단 콘텐츠를 가리지 않는지 (스크롤로 벗어나는지)
  5. 기존 게임 3개가 정상 플레이되는지, `/api/ginkgo/*` 랭킹이 그대로 동작하는지

## 3. 업로드 (수동 승인 필요)

- 업로드는 이 브랜치에서 자동화하지 않았습니다.
  이전 배포와 같은 방식으로 올리세요: Cloudflare 대시보드에서 Worker `potbreaker`에
  `production-ginkgo-floor-qa.js`를 업로드하거나, 기존 배포 스크립트와 같은 Cloudflare API 방식을
  사용하세요. 업로드할 때 D1 바인딩 `POTBREAKER_DB`를 반드시 유지하고,
  트래픽 100%로 배포하세요.
- 주의: `cloudflare/worker.js`(기준본) 자체를 그대로 다시 업로드하지 마세요.
  반드시 `production-ginkgo-floor-qa.js`(패치 포함본)를 올리세요.
- 업로드에 필요한 Cloudflare 계정·토큰은 이 문서에 적지 않았습니다.
  기존 배포 때 사용한 계정과 방식을 그대로 쓰세요.

## 4. 배포 후 확인 체크리스트

다음을 순서대로 확인하고, 하나라도 실패하면 롤백을 검토하세요.

1. `https://potbreaker.com/health` → 결정한 버전이 보고되는지 확인
2. `https://potbreaker.com/ginkgo` → 200, 잎이 초록으로 보이는지 확인
3. `https://potbreaker.com/floor` → 200, 게임이 시작되고 안내 배너가 세로 화면에서만 보이는지 확인
4. 홈과 메인 게임이 그대로 동작하는지 확인
5. `/api/ginkgo/rankings` 등 기존 API가 그대로 동작하는지 확인
6. 깅코 랭킹 제출(닉네임, 1회)이 그대로 동작하는지 확인

## 5. 롤백

- 문제가 생기면 Cloudflare 대시보드에서 이전 버전(Worker #239, 앱 v1.0.93, 또는
  P0가 먼저 배포됐다면 그 버전)으로 되돌리세요. Worker #239의 버전 ID는
  `4781b63f-95cf-4fc3-a9a7-cf0c5b534325`,
  배포 ID는 `b39d1c25-018a-4721-9b95-c39161e26db7`입니다.
- 롤백 후에는 `/health`가 다시 이전 버전을 보고하는지 확인하세요.
