# 3게임 일관성 fix2 합본 (2026-12-16)

베이스 라이브 #248 (`bd50649574eef7adcf4a5414f74d22d39138710119c0265eab39f086da9cea3d`,
unified-frame) 위에 게임별 델타 3개를 export 앵커 앞에 순서대로
(RE → 깅코 → 플로어) 삽입한 합본. 각 델타는 needle 체크 + 경로 스코프.

- `cloudflare/re-fix2-20261216.js` (`pb-re-fix2-20261216`, `/`·`/en`·`/ja`·`/zh`만):
  인트로 세로 레이아웃(768/390), 세로 게임플레이 컨트롤 프레임 안 배치,
  데스크톱 dpad 숨김, 종료 화면 홈 버튼.
- `cloudflare/ginkgo-fix2-20261216.js` (`pb-ginkgo-fix2-20261216`, `/ginkgo*`만):
  인트로 프레임 안, 타이틀 버튼, 회전 제거·정사각 셀, 종료/랭킹,
  다시 시작이 실제로 재시작.
- `cloudflare/floor-fix2-20261216.js` (`pb-floor-fix2-20261216`, `/floor`만):
  보드 폴드 안, 390 독이 보드 셀32 안 가림, 인트로 정사각 4컷 CTA 표시,
  캐릭터 선택, 종료 모달 z-index.

- `cloudflare/skills-fix2-20261217.js` (`pb-skills-fix2-20261217`, 전 HTML):
  4스킬 감사 명확 위반만 CSS 수정 — 탭 하이라이트 제거, 터치 sticky-hover
  리셋, 44px 터치 타깃(난이도/언어/하단 링크/가이드/랭킹 닫기), 언어
  select 16px, press scale(.97), Floor reduced-motion 보완, RE 390 하단
  링크 잘림 해소, safe-area 하단. 디자인 판단 항목은 미변경.

## 빌드
- `scripts/build_consistency_fix2_worker.py --base < #248 빌드 > --out <출력>`
  (베이스 SHA 불일치·마커 중복·앵커 비유일 시 거부)
- 합본 SHA256 `994a4e755894b82739889e261977393edb60de37d1350582a06c176a3d1ddd16`
  (6,056,347 bytes, `.mjs`/`.js` 동일)

## 검증 (배포 전, 동일 SHA 로컬 서빙 127.0.0.1:8830 + 헤드리스 크롬)
- 스테이징 26페이지 전부 200, nav/unified-frame/AdSense 배치 유지,
  fix2 마커는 스코프 경로에만 존재, `/health` 1.0.94 database true,
  sitemap 26 — `tests/staging-check.mjs` ALL PASS.
- 프레임 실측 3게임 동일: 390×844 (0,106,390,738), 1280×800 (0,57,1280,720)
  — `tests/measure-smoke.mjs` ALL PASS.
- 타이틀 시작 버튼 → 인트로 → 게임플레이 스모크 3게임 × 2뷰포트 PASS.
  스크린샷 타이틀/인트로/플레이 각 390×844·1280×800 육안 검수
  (RE 플레이는 Pyodide CDN 터널 실패로 로컬 pyodide 라우팅해 촬영).
- 실기기 체감은 미확인.

## 배포 / 롤백
- Cloudflare Worker `potbreaker` 단일 업로드 100%, D1 `POTBREAKER_DB` + 라우트 유지.
- 롤백: Worker #248.
- 브랜치 `consistency-fix2-20261216`, draft PR (머지 안 함).
