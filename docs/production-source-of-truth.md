# potbreaker 운영 소스 기준

`cloudflare/worker.js`는 Cloudflare 운영 Worker의 content/v2 보관본입니다.

- 기준 날짜: 2026-12-05
- 운영 버전: `8d465429-31fe-4ee7-8482-6dba54ea9021`
- 배포 ID: `482bb5fb-463a-427c-b165-5953ca6a671f`
- 트래픽: 100%
- D1 바인딩: `POTBREAKER_DB`

운영 변경은 현재 운영본을 기준으로 하며, 이전 `scripts/build_worker.py`와 `web/` 초기 소스로 운영 Worker를 다시 생성하지 않습니다. content/v2는 multipart 포장을 포함하므로 동기화 비교 시 실제 모듈 내용을 비교합니다.
