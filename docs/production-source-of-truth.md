# potbreaker 운영 소스 기준

`cloudflare/worker.js`는 Cloudflare 운영 Worker의 content/v2 보관본입니다.

- 기준 날짜: 2026-12-05
- 운영 버전: `4781b63f-95cf-4fc3-a9a7-cf0c5b534325`
- 배포 ID: `b39d1c25-018a-4721-9b95-c39161e26db7`
- 트래픽: 100%
- D1 바인딩: `POTBREAKER_DB`

운영 변경은 현재 운영본을 기준으로 하며 이전 초기 소스로 재생성하지 않습니다. content/v2는 multipart 포장을 포함하므로 실제 모듈 내용을 비교합니다.

## AdSense P0 v1.0.94 (2026-12-11, 배포 전)

- 브랜치: `adsense-p0-low-value-content` (main 9b11194에서 분기)
- 패치: `cloudflare/adsense-p0-20261211.js` — `worker_default.fetch`를 감싸는 오버레이 델타.
  새 페이지 8개(`/contact`, `/guide/*` 4개, `/world`, `/faq`, `/updates`),
  정보성 페이지 광고 스크립트 무조건 로드, 사이트맵 추가, `/health` 1.0.94 보고.
- 빌드: `scripts/restore_potbreaker_worker_v1_0_94.py`가 기준본 SHA-256
  (`2d84aecd7769a614cc833ab1b46367fa39899c534de9bb14b61c98f17c8147df`)을 확인한 뒤
  `cloudflare/production-v1.0.94.js`를 만듭니다. 이 스크립트는 배포하지 않습니다.
- 배포 절차와 확인 체크리스트: `cloudflare/adsense-p0-DEPLOY.md`.
- 이 P0는 아직 라이브에 배포되지 않았습니다. 배포 후 기준 날짜·운영 버전·배포 ID를
  위 항목에 새로 기록하세요.
