# AdSense P0 (v1.0.94) 배포 안내 — 아직 배포하지 마세요

이 문서는 `adsense-p0-low-value-content` 브랜치의 변경을 라이브에 올리는 절차입니다.
브랜치를 머지하거나 라이브에 배포하기 전에 아래 검증 단계를 순서대로 수행하세요.

## 0. 전제 — 라이브 소스가 무엇인지

- 라이브 소스는 `cloudflare/worker.js`이며, Cloudflare에서 내려받은 content/v2 번들입니다
  (Worker #239, 앱 v1.0.93, 2026-12-05 배포).
- `web/index.html`은 v1.0.0 스냅샷이라 라이브 소스가 아닙니다.
  `scripts/build_worker.py`는 보관된 초기 버전을 만들 뿐이므로 운영 배포에 쓰지 마세요.
- 이번 변경은 `cloudflare/adsense-p0-20261211.js`라는 오버레이 패치 파일 하나에 들어 있습니다.
  게임 로직, 랭킹, D1 바인딩을 건드리지 않습니다.

## 1. 빌드 (배포 아님)

```bash
git checkout adsense-p0-low-value-content
python scripts/restore_potbreaker_worker_v1_0_94.py
```

- 스크립트는 기준본 `cloudflare/worker.js`의 SHA-256을 먼저 확인합니다
  (`2d84aecd7769a614cc833ab1b46367fa39899c534de9bb14b61c98f17c8147df`).
  기준본이 다르면 중단됩니다.
- 결과물은 `cloudflare/production-v1.0.94.js`입니다. 출력된 SHA-256을
  `deployments/potbreaker-production-20261211.json`에 새로 기록하세요.
  (이 브랜치에는 빌드 결과물을 커밋하지 않았습니다. 빌드한 사람이 직접 확인하고 기록합니다.)

## 2. 배포 전 검증 (스테이징/프리뷰 권장)

- 가능하다면 프로덕션 DB가 아닌 별도 환경(Worker Preview 또는 스테이징 Worker)에
  `production-v1.0.94.js`를 먼저 올려 테스트하세요.
  프로덕션 D1(`POTBREAKER_DB`)에 테스트 기록을 남기지 마세요.
- 패치 파일 자체의 하니스 테스트는 이미 통과했습니다
  (`node --check` + 스텁 fetch 기준 29개 검사: 새 페이지 8개, 홈·소개·개인정보·사이트맵·/health·404).
  이는 스텁 기준이므로 라이브 환경 검증을 대신하지 않습니다.

## 3. 업로드 (수동 승인 필요)

- 업로드는 이 브랜치에서 자동화하지 않았습니다.
  이전 배포와 같은 방식으로 올리세요: Cloudflare 대시보드에서 Worker `potbreaker`에
  `production-v1.0.94.js`를 업로드하거나, 기존 배포 스크립트와 같은 Cloudflare API 방식을
  사용하세요. 업로드할 때 D1 바인딩 `POTBREAKER_DB`를 반드시 유지하고,
  트래픽 100%로 배포하세요.
- 주의: `cloudflare/worker.js`(기준본) 자체를 그대로 다시 업로드하지 마세요.
  반드시 `production-v1.0.94.js`(패치 포함본)를 올리세요.
- 업로드에 필요한 Cloudflare 계정·토큰은 이 문서에 적지 않았습니다.
  기존 배포 때 사용한 계정과 방식을 그대로 쓰세요.

## 4. 배포 후 확인 체크리스트

다음을 순서대로 확인하고, 하나라도 실패하면 롤백을 검토하세요.

1. `https://potbreaker.com/health` → `{"ok":true,"version":"1.0.94",...}` 인지 확인
2. `https://potbreaker.com/contact` → 문의 페이지가 200으로 뜨는지 확인
3. 새 페이지 8개가 모두 200인지 확인:
   `/guide/pot-breaker-re`, `/guide/ginkgo`, `/guide/floor`, `/guide/strategy`,
   `/world`, `/faq`, `/updates`, `/contact`
4. 홈과 `/about`의 HTML 소스에 `adsbygoogle.js?client=ca-pub-7687564326575687`이
   들어 있는지 확인 (브라우저 소스 보기)
5. `/sitemap.xml`과 `/sitemap.txt`에 새 URL 8개가 들어 있는지 확인
6. `/privacy`의 광고 문구가 새 문구로 바뀌고 최종 갱신일이 2026-12-11인지 확인
7. 게임 3개가 정상 플레이되는지 확인 (홈, `/ginkgo`, `/floor` — 광고 스크립트가
   게임 화면에는 들어가지 않는 것이 정상입니다)
8. `/api/rankings` 등 기존 API가 그대로 동작하는지 확인

## 5. 롤백

- 문제가 생기면 Cloudflare 대시보드에서 이전 버전(Worker #239, 앱 v1.0.93)으로
  되돌리세요. 이전 버전 ID는 `4781b63f-95cf-4fc3-a9a7-cf0c5b534325`,
  배포 ID는 `b39d1c25-018a-4721-9b95-c39161e26db7`입니다.
- 롤백 후에는 `/health`가 다시 `1.0.93`을 보고하는지 확인하세요.

## 6. 애드센스 재신청 전 확인

- 배포 후 최소 하루 정도 크롤러가 새 페이지를 읽을 시간을 두고,
  Search Console에서 새 URL이 색인되는지 확인한 뒤 재신청하세요.
- 재신청 전에 `/contact`가 404가 아닌지, 광고 스크립트가 소스에 보이는지,
  개인정보 문구와 실제 동작이 일치하는지를 위 체크리스트로 다시 확인하세요.
