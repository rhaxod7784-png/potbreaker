# 홈 게임 사라짐 + 깅코 전부 녹색 수정 (2026-12-16)

## 1. 홈에서 게임이 안 보임
- 원인(검증): six-fix 깅코 인트로 CSS `body:has(#intro:not([hidden]))`가
  폿 홈에도 상시 매칭. 깅코는 `hidden` 속성을 토글하지만 폿 홈/플로어는
  `class="hidden"`만 토글해 속성이 없음. 세로(≤900px)에서
  `.viewport`/`.stage` height:auto + `.screen` 절대배치 → 스테이지 높이 0 붕괴.
  SEO/가이드 텍스트만 위로 올라와 보였음 (Jang 스크린샷과 일치).
- 수정: 선택자를 `body:has(#ginkgo-stage):has(#intro:not([hidden]))`로
  깅코 페이지에만 한정. 시작 버튼 absolute 복원, 세로에서 뷰포트 높이
  `100dvh - nav`, 스테이지 높이 100%.

## 2. 깅코 전부 녹색
- 원인(검증): leaf1(노란잎)이 이전 QA에서 #ffc62f → #a9d94a로 바뀌어
  leaf0(초록잎)과 거의 같은 녹색이 됨. 도움말은 여전히 "초록잎, 노란잎".
- 수정: leaf0 진한 초록 / leaf1 노란잎+◆ / fruit2 익은 열매(작은 원형,
  빨간 테두리, ★) / fruit3 썩은 열매(어두운 갈색, ×). 색만이 아니라
  모양·표시로도 구분. 규칙·타이밍·점수 불변.
- `/guide/ginkgo`에 단계 색상 설명 추가.

## 빌드/배포
- 베이스: 라이브 #243 빌드 sha256 92381037… (검증 후 빌드)
- 결과: 5,961,744 bytes, sha256 11f28769375100bf37713fab5174fe63f2048ca8deb1b1762ec510414e3c3c26
- 스테이징: 26페이지 200, nav/AdSense 배치 불변, sitemap 26, health 1.0.94 — ALL PASS
- 롤백: Worker #243 (03d3f25a…)
