# potbreaker 운영 소스 기준

`cloudflare/worker.js`는 Cloudflare 운영 Worker의 content/v2 보관본입니다.

- 기준 날짜: 2026-12-05
- 운영 버전: `4781b63f-95cf-4fc3-a9a7-cf0c5b534325`
- 배포 ID: `b39d1c25-018a-4721-9b95-c39161e26db7`
- 트래픽: 100%
- D1 바인딩: `POTBREAKER_DB`

운영 변경은 현재 운영본을 기준으로 하며 이전 초기 소스로 재생성하지 않습니다. content/v2는 multipart 포장을 포함하므로 실제 모듈 내용을 비교합니다.
