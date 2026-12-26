# 라이브 체인 델타 아카이브 (2026-12-26 통합)

현 라이브 번들(`cloudflare/live/parts/worker.part-* (조립본 worker-live.js)`, v1.0.95, SHA `0bfa8810…`)에 누적된 오버레이 델타를 배포 순서대로 보관한다.
각 델타는 `worker_default.fetch`를 감싸는 needle-checked 텍스트 패치이며, 실행 순서는 래핑 역순(마지막 델타가 먼저 요청을 본다)이라 순서 자체가 의미론이다.
베이스(esbuild 번들) + 2026-11 SEO/테마/광고 품질 오버레이는 이 아카이브에 없고 정본 번들 안에만 있다.

| 순서 | 파일 | 원본 위치 (워크스페이스) | 라이브 Worker | PR | 크기(B) |
|---:|---|---|---|---|---:|
| 1 | `01-navigation-20261213.js` | `potbreaker-nav-fix/cloudflare/navigation-20261213.js` | #241 | #19 | 7,247 |
| 2 | `02-sixfix-20261213.js` | `potbreaker-sixfix/cloudflare/sixfix-20261213.js` | #242 | #20 | 19,584 |
| 3 | `03-indexing-20261214.js` | `potbreaker-ability-indexing-20261214/repo-files/cloudflare/indexing-20261214.js` | #243 (ability와 결합 배포) | #21 | 20,079 |
| 4 | `04-floor-ability-20261214.js` | `potbreaker-ability-indexing-20261214/repo-files/cloudflare/floor-ability-20261214.js` | #243 (indexing과 결합 배포) | #21 | 30,711 |
| 5 | `05-home-ginkgo-fix-20261216.js` | `potbreaker-home-ginkgo-fix-20261216/cloudflare/home-ginkgo-fix-20261216.js` | #244 | #22 | 4,631 |
| 6 | `06-floor-capture-20261216.js` | `potbreaker-floor-capture-20261216/cloudflare/floor-capture-20261216.js` | #245 | #23 | 11,862 |
| 7 | `07-re-title-charge-20261216.js` | `potbreaker-re-title-fix-20261216/cloudflare/re-title-charge-20261216.js` | #246 | #24 | 20,156 |
| 8 | `08-re-single-button-20261216.js` | `potbreaker-re-single-button-20261216/cloudflare/re-single-button-20261216.js` | #247 | #25 | 5,563 |
| 9 | `09-unified-frame-20261216.js` | `potbreaker-consistency-20261216/frame-fix/cloudflare/unified-frame-20261216.js` | #248 | #26 | 8,983 |
| 10 | `10-re-fix2-20261216.js` | `potbreaker-consistency-20261216/fix2/cloudflare/re-fix2-20261216.js` | #249 (fix2 4종 결합) | #27 | 12,057 |
| 11 | `11-ginkgo-fix2-20261216.js` | `potbreaker-consistency-20261216/fix2/cloudflare/ginkgo-fix2-20261216.js` | #249 (fix2 4종 결합) | #27 | 17,992 |
| 12 | `12-floor-fix2-20261216.js` | `potbreaker-consistency-20261216/fix2/cloudflare/floor-fix2-20261216.js` | #249 (fix2 4종 결합) | #27 | 14,721 |
| 13 | `13-skills-fix2-20261217.js` | `potbreaker-consistency-20261216/fix2/cloudflare/skills-fix2-20261217.js` | #249 (fix2 4종 결합) | #27 | 3,260 |
| 14 | `14-unify-20261217.js` | `potbreaker-unify-20261217/cloudflare/unify-20261217.js` | #250 | #28 | 19,263 |
| 15 | `15-no-plabel-20261217.js` | `potbreaker-no-plabel-20261217/cloudflare/no-plabel-20261217.js` | #251 | #29 | 1,856 |
| 16 | `16-keuda-bite-20261217.js` | `potbreaker-keuda-bite-20261217/cloudflare/keuda-bite-20261217.js` | #252 | 미생성 (승인 카드 만료, docs 기록) | 18,917 |
| 17 | `17-keuda-bite1-20261217.js` | `potbreaker-keuda-bite-20261217/cloudflare/keuda-bite1-20261217.js` | #253 | 미생성 (승인 카드 만료, docs 기록) | 4,766 |
| 18 | `18-floor-evade-20261217.js` | `potbreaker-floor-evade-deploy-20261217/cloudflare/floor-evade-20261217.js` | #254 | #31 | 20,992 |
| 19 | `19-leap-fix-20261217.js` | `potbreaker-leap-fix-20261217/cloudflare/leap-fix-20261217.js` | #255 | #32 | 13,293 |
| 20 | `20-overtime-20261217.js` | `potbreaker-overtime-20261217/cloudflare/overtime-20261217.js` | #256 | #33 | 5,784 |
| 21 | `21-overtime-art-20261217.js` | `potbreaker-overtime-art-20261217/cloudflare/overtime-art-20261217.js` | #257 | #34 | 1,267 |
| 22 | `22-overtime-newart-20261217.js` | `potbreaker-overtime-newart-20261217/cloudflare/overtime-newart-20261217.js` | #257 이후 (2026-12-21, v1.0.94 5ca74f7f; 번호 미확인) | 없음 | 1,278 |
| 23 | `23-titles-delta-20261222.js` | `potbreaker-overtime-newart-20261217/build/titles-delta-20261222.js` | v1.0.95 (425be573; 번호 미확인) | 없음 | 15,674 |
| 24 | `24-content-delta-20261226.js` | `potbreaker-adsense-content-20261226/build/content-delta-20261226.js` | 현 라이브 (0bfa8810; 번호 미확인) | 없음 | 24,683 |

## 주의
- 20–22번(overtime 3종)은 `__OVERTIME_HTML_JSON__`/`__GUIDE_HTML_JSON__` 플레이스홀더를 빌드 시점에 게임/가이드 HTML(JSON)로 치환하는 래퍼 원본이다. 치환된 실물은 정본 번들 안에 있다.
- 23번 칭호는 플레이스홀더 래퍼(`cloudflare/titles-20261222.js`)가 아니라 치환 완료본 `build/titles-delta-20261222.js`를 보관했다. 24번 콘텐츠도 `build/content-delta-20261226.js` 실물이다.
- 3·4번(indexing+floor-ability)은 #243 결합 배포, 10–13번(fix2 4종)은 #249 결합 배포다. 순서는 번들 내 오프셋 순서 기준.
- PR 번호는 2026-12-26 GitHub 열린 PR 목록에서 확인했다. keuda-bite 2종은 승인 카드 만료로 PR 미생성이 docs에 기록돼 있다. 22–24번(12/21 뒤통수 아트·12/22 칭호·12/26 콘텐츠)은 PR 없음.
- 이 아카이브는 이력 보관용이다. 재빌드는 델타 재조립이 아니라 정본 번들 복사 + SHA assert(`scripts/build.mjs`)로 한다.
