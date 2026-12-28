# pixelfx — 출처·라이선스 고지

이 디렉터리의 코드는 아래 오픈소스 프로젝트에서 가져왔습니다.

- 프로젝트: pixelfx — Code-driven pixel art effects and animations
- 저장소: https://github.com/patch-gg/pixelfx
- 버전: 0.3.1 (package.json)
- 커밋: 5294518ce7c72e48b6100a744596e0acf57f2826 (2026-11-12)
- 라이선스: MIT License — 전문은 이 디렉터리의 `LICENSE` 파일 참조
- 저작권: Copyright (c) 2026 Patch / Copyright (c) 2026 Hugo Duprez
- 추가 고지: `NOTICE.md` 참조 (Sprite Fusion / Hugo Duprez, Hollow Crown / rehan-remade 적응 부분 포함)

## 가져온 파일
- `src/core/*.js` 전체 (이펙트 런타임: fx, painter, sim, particles 등)
- `src/fx/impacts/hit-spark.js` — 항아리 명중
- `src/fx/explosions/small-explosion.js` — 좀비 처치
- `src/fx/explosions/firework-burst.js` — 이대리 폭죽/각성 연출
- `src/fx/pickups/collect-burst.js`, `src/fx/pickups/_lib.js` — XP 젬 획득
- `src/fx/ui/confetti.js` — 레벨업
- `src/fx/holy/holy-pillar.js`, `src/fx/holy/_lib.js` — 레벨업 빛기둥
- `LICENSE`, `NOTICE.md` — 원본 그대로 보존

## 가져오지 않은 것
- `gallery/fonts`의 Patch Pixel 폰트 — MIT 라이선스 제외 대상이라 사용하지 않음
- 그 외 이펙트 230여 종, gallery, tools, skills

## 수정 사항
원본 파일은 수정하지 않았습니다 (파일 헤더의 출처 주석 포함 그대로).
게임 쪽 연결 코드는 `../../index.html`의 모듈 스크립트에 있습니다.
