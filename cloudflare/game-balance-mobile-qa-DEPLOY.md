# 게임 밸런스·모바일 QA (2026-12-11) 배포 안내 — 아직 배포하지 마세요

이 문서는 `game-balance-mobile-qa` 브랜치의 변경을 라이브에 올리는 절차입니다.
브랜치를 머지하거나 라이브에 배포하기 전에 아래 검증 단계를 순서대로 수행하세요.

## 0. 전제 — 무엇이 라이브에 올라가고, 무엇이 안 올라가는지

- 라이브 소스는 `cloudflare/worker.js`이며, Cloudflare에서 내려받은 content/v2 번들입니다
  (Worker #239, 앱 v1.0.93, 2026-12-05 배포).
- `web/index.html`은 v1.0.0 스냅샷이라 라이브 소스가 아닙니다.
  `scripts/build_worker.py`는 보관된 초기 버전을 만들 뿐이므로 운영 배포에 쓰지 마세요.
- 이 브랜치의 변경은 두 갈래로 나뉩니다. **두 갈래를 혼동하지 마세요.**

| 갈래 | 파일 | 라이브 반영 방법 |
|---|---|---|
| A. 표면 CSS/뷰포트만 | `cloudflare/game-balance-mobile-qa-20261211.js` (오버레이) | 아래 1절의 빌드로 `production-balance-qa.js`를 만들어 수동 업로드. 게임 로직·D1을 건드리지 않음 |
| B. 엔진·UI JS | `web/game.py`, `web/index.html` 내장 Python·JS, `tests/test_potbreaker_re.py` | **오버레이로 못 올림.** 번들 복원·재빌드 경로를 별도로 결정해야 함. 이 브랜치에는 그 경로가 없음 |

- 갈래 B가 라이브에 반영되려면, Cloudflare에서 현재 Worker 번들을 내려받아
  `web/`의 변경을 번들 안의 게임 코드에 반영한 뒤 다시 업로드하는 절차가 필요합니다.
  그 절차는 이 문서에 없습니다. Jang의 결정이 필요합니다. **갈래 A만 배포했다고
  밸런스가 잡혔다고 말하지 마세요.**

## 1. 빌드 — 갈래 A (오버레이)만 해당 (배포 아님)

```bash
git checkout game-balance-mobile-qa
python scripts/restore_potbreaker_worker_balance_qa.py
```

- 스크립트는 기준본 `cloudflare/worker.js`의 SHA-256을 먼저 확인합니다
  (`2d84aecd7769a614cc833ab1b46367fa39899c534de9bb14b61c98f17c8147df`).
  기준본이 다르면 중단됩니다.
- 결과물은 `cloudflare/production-balance-qa.js`입니다. 출력된 SHA-256을
  `deployments/`에 새로 기록하세요.
  (이 브랜치에는 빌드 결과물을 커밋하지 않았습니다. 빌드한 사람이 직접 확인하고 기록합니다.)
- **AdSense P0(`adsense-p0-low-value-content`, v1.0.94)가 먼저 배포됐다면** 기준본은
  P0 생산 파일이 됩니다. 이 경우 스크립트의 BASE_SHA256을 그때의 P0 생산 파일
  SHA-256으로 바꿔 기록하고, 두 오버레이가 모두 한 번씩만 들어갔는지
  마커(`POTBREAKER_ADSENSE_P0_20261211`, `POTBREAKER_GAME_BALANCE_MOBILE_QA_20261211`)
  로 확인하세요. P0가 배포되지 않았다면 이 오버레이만 적용됩니다.

## 2. 배포 전 검증 (스테이징/프리뷰 권장)

- 가능하다면 프로덕션 DB가 아닌 별도 환경(Worker Preview 또는 스테이징 Worker)에
  `production-balance-qa.js`를 먼저 올려 테스트하세요.
  프로덕션 D1(`POTBREAKER_DB`)에 테스트 기록을 남기지 마세요.
- 오버레이 파일은 `node --check`를 통과했습니다. 이는 문법 검사이며,
  라이브 환경 검증이나 실기기 검증을 대신하지 않습니다.
- 갈래 B의 테스트(`tests/test_potbreaker_re.py`)는 이 작업에서 **로컬 실행하지
  않았습니다.** 클론한 저장소 내용이 실행 위험 검사를 통과하지 못해, 실행하지 않고
  문법 검사(`ast.parse`)와 diff 확인만 했습니다. CI 또는 별도 기기에서
  `pytest tests/test_potbreaker_re.py`를 실행해 확인하세요.

## 3. 업로드 (수동 승인 필요)

- 업로드는 이 브랜치에서 자동화하지 않았습니다.
  이전 배포와 같은 방식으로 올리세요: Cloudflare 대시보드에서 Worker `potbreaker`에
  `production-balance-qa.js`를 업로드하거나, 기존 배포 스크립트와 같은 Cloudflare API 방식을
  사용하세요. 업로드할 때 D1 바인딩 `POTBREAKER_DB`를 반드시 유지하고,
  트래픽 100%로 배포하세요.
- 주의: `cloudflare/worker.js`(기준본) 자체를 그대로 다시 업로드하지 마세요.
  반드시 패치 포함본을 올리세요.
- 업로드에 필요한 Cloudflare 계정·토큰은 이 문서에 적지 않았습니다.
  기존 배포 때 사용한 계정과 방식을 그대로 쓰세요.

## 4. 배포 후 확인 체크리스트 (갈래 A만)

다음을 순서대로 확인하고, 하나라도 실패하면 롤백을 검토하세요.

1. `https://potbreaker.com/health` → 버전이 그대로 `1.0.93`인지 확인
   (이 오버레이는 버전을 바꾸지 않습니다)
2. 게임 페이지 HTML 소스에 `pb-balance-mobile-qa-20261211` 스타일이 들어 있는지 확인
3. 뷰포트 메타에 `user-scalable=no`가 없는지 확인
4. 모바일 실기기에서 방향 패드 버튼이 최소 48px인지, 반투명한지 확인
5. 좁은 화면(700px 이하)에서 도움말 줄이 겹치지 않는지 확인
6. 게임 3개가 정상 플레이되는지 확인 (홈, `/ginkgo`, `/floor`)
7. `/api/rankings` 등 기존 API가 그대로 동작하는지 확인

## 5. 롤백

- 문제가 생기면 Cloudflare 대시보드에서 이전 버전(Worker #239, 앱 v1.0.93)으로
  되돌리세요. 이전 버전 ID는 `4781b63f-95cf-4fc3-a9a7-cf0c5b534325`,
  배포 ID는 `b39d1c25-018a-4721-9b95-c39161e26db7`입니다.
- 롤백 후에는 `/health`가 다시 `1.0.93`을 보고하는지 확인하세요.

## 6. 갈래 B (엔진·UI JS)를 라이브에 올리기 전에

- 번들 복원·재빌드 경로를 먼저 정하세요. `web/index.html`을 그대로 올리는 것은
  라이브 소스가 아니므로 소용없습니다.
- 경로가 정해지면 스테이징에서 반드시 확인하세요: 보스 정면 시야(사각 제거),
  피격 붉은 비네트, 종료 후 700ms 안에 재시작, 방향 패드 드래그, 멀티터치 해제.
- 실기기 QA 항목은 `docs/game-balance-mobile-qa-20261211.md` 7절을 보세요.
