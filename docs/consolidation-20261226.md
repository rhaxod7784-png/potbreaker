# Potbreaker 통합 (2026-12-26)

Jang 지시 "게임 소스와 에셋들 모아서 보강해봐 / 전체 다"에 따른 통합 기록.
라이브 동작 변경 없음, 삭제 없음(obsolete는 표시만), 머지는 Jang 결정.

## 현황

- 라이브: potbreaker.com v1.0.95, 4게임(RE·깅코·플로어·야근 브레이커).
  정본 번들 `cloudflare/live/parts/worker.part-* (조립본 worker-live.js)` 7,669,587B,
  SHA256 `0bfa881017f54f721d79e55d03199af595c046ee3a4547b6fa9a37683d61e005`
  (2026-12-26 라이브에서 GET으로 수신, `cloudflare/live/MANIFEST.json` 참조).
- 기존 repo main의 `cloudflare/worker.js`는 2026-12-05 보관본이라 현 라이브를
  재현할 수 없다. 이 통합이 정본을 repo로 가져온다.
- 번들 구조: esbuild 베이스 1개(74.5%) 위에 `worker_default.fetch`를 감싸는
  오버레이 델타 누적(fetch 래핑 42회). 실행 순서는 래핑 역순이라 순서가 의미론이다.
  이미지 data URI 78회 등장/고유 60개가 번들 문자의 86.1%를 차지한다.
- 바인딩은 D1 `POTBREAKER_DB` 하나. 개행 CRLF/LF 혼합 — 포매터/줄바꿈 정규화 금지
  (`.gitattributes`의 `-text` 참조).

## 워크스페이스 인벤토리 요약

조사 대상 28개 디렉터리, 총 **686.7 MiB, 1,411 파일** (2026-12-26, 읽기 전용).
구성: 빌드 번들 사본 273.6 MiB / 스크린샷·감사 PNG 168.5 MiB /
node_modules 실물 86.6 MiB / 기타 이미지 66.7 MiB / 소스·문서·테스트 46.4 MiB /
영상·음성 24.2 MiB / pyodide 13.2 MiB / .git 7.5 MiB.
실제 소스(델타·테스트·문서)는 전체의 7% 미만이고, 해시 중복 잉여 사본만 172.8 MiB다.

| 분류 | 디렉터리 |
|---|---|
| LIVE-SOURCE (현 라이브 델타 원본) | nav-fix, sixfix, ability-indexing-20261214, home-ginkgo-fix, floor-capture, re-title-fix, re-single-button, consistency(fix2·frame-fix), unify, no-plabel, keuda-bite, floor-evade-deploy, leap-fix, overtime-newart(뒤통수 아트+칭호 동거), adsense-content-20261226 |
| DRAFT (스테이징·베이스) | potbreaker(repo 체크아웃: 구 worker.js·snapshot은 obsolete, Android app/·web/game.py는 보관 가치), p0-staging, ginkgo-floor-qa-staging |
| OBSOLETE (반려·대체) | floor-ability-balance, indexing-fix(둘 다 ability-indexing에 흡수), floor-evade(구 sim), overtime(도형 아트 반려), overtime-art(재활용 아트 반려, #257), qa-staging, pr-work(변형 번들 61.4MiB) |
| MEDIA | potbreaker-reels 145.5MiB (완성 mp4·커버·캡션 + node_modules·pyodide) |
| JUNK | art-audit, balance-qa(빈 디렉터리), 각 디렉터리의 번들 .js/.mjs 쌍·스크린샷 중복 |

칭호+공유 델타(2026-12-22)는 별도 디렉터리가 아니라
`potbreaker-overtime-newart-20261217` 안에 있다(`game/titles.js`,
`build/titles-delta-20261222.js`). 파일로 존재하는 캐릭터 아트는 overtime-newart의
뒤통수 스프라이트뿐이고, 나머지 3게임 아트는 번들 base64로만 존재해 이번에 추출했다.

## 이 통합이 repo에 넣는 것

```
cloudflare/live/parts/worker.part-* (조립본 worker-live.js)   정본 라이브 번들 (바이트 동일, 포맷 금지)
cloudflare/live/MANIFEST.json    sha256·bytes·version·베이스 체인·바인딩
cloudflare/assets/manifest.json  추출 이미지 60개 목록 (해시·치수·오프셋·구간)
cloudflare/assets/*.b64.txt      이미지 60개 base64 텍스트 (스냅샷 푸시 UTF-8 전용)
cloudflare/deltas/NN-*.js        라이브 체인 델타 24종 아카이브 + README 표
scripts/build.mjs                정본 복사 + SHA assert (불일치 시 실패)
scripts/verify_live.py           읽기 전용 라이브 검증 (번들 SHA·라우트·sitemap 28)
scripts/extract_assets.py        b64.txt → 이미지 복원 + 해시 검증
scripts/deploy_one_exec.py       원-익젝 배포 방식 (승인 카드 1장, 베이스 SHA 가드)
tests/smoke-consolidation.mjs    오프라인 스모크 (SHA·마커·라우트·에셋·프레임 변수)
docs/consolidation-20261226.md   이 문서
.gitattributes                   live/* 와 assets/*.b64.txt 줄바꿈 변환 금지
```

## 재빌드 / 검증 / 배포 절차

1. 재빌드: `node scripts/build.mjs` → `build/worker.js`가 정본과 바이트 동일함을
   SHA assert로 보장한다. 모듈 소스에서 빌드해 같은 SHA를 만드는 경로는 없다.
2. 오프라인 검증: `node tests/smoke-consolidation.mjs`
   (번들 SHA, 델타 마커, sitemap 28 라우트, 에셋 60개 해시, 프레임 CSS 변수).
3. 라이브 대조(읽기 전용): `python3 scripts/verify_live.py`
   (라이브 번들 SHA vs MANIFEST, `/`·`/ginkgo`·`/floor`·`/overtime`·`/guide`·
   `/health` 200, sitemap 28개).
4. 에셋 복원: `python3 scripts/extract_assets.py` → `cloudflare/assets/images/`
   (생성물, 바이너리 커밋 금지).
5. 새 수정 배포: 지금까지처럼 새 오버레이 델타를 export 앵커 앞에 삽입하고,
   `scripts/deploy_one_exec.py` 방식(한 번의 exec 안에서 청크 삽입+PUT+정리,
   베이스 SHA 가드)으로 배포한다. 배포 후 라이브를 다시 받아
   `worker-live.js` + `MANIFEST.json`을 함께 갱신하고 델타를
   `cloudflare/deltas/`에 다음 번호로 아카이브한다. 배포는 Jang 승인 사항이다.

## Obsolete 목록 (표시만, 삭제는 Jang 결정)

잠재 정리량 약 480–520 MiB(전체의 ~70%). 이 통합에서는 아무것도 지우지 않았다.

| 후보 | 크기 | 근거 |
|---|---|---|
| potbreaker-pr-work 전체 | 61.4MiB | 12-11 변형 번들 8개, 소스는 타곳 사본 |
| consistency fix/floor/ginkgo/re + screenshots | ~110MiB | 감사 스크린샷 254장 대부분 (fix2·frame-fix 델타만 라이브) |
| reels/node_modules + pyodide | 99.8MiB | 재설치 가능. 단 아래 심링크 체인 해소 후 |
| reels videos/ webm + 프레임 PNG | ~35MiB | 완성 mp4(out/)만 남기면 됨 |
| 각 LIVE 디렉터리의 번들 쌍·구 베이스 | ~90MiB | 해시 중복 172.8MiB의 대부분 |
| overtime + overtime-art | 17.5MiB | 도형/재활용 아트 반려판 |
| indexing-fix + floor-ability-balance | 13.1MiB | ability-indexing 결합판으로 대체 |
| potbreaker snapshots/v218 + 구 worker.js | 10.8MiB | 구본 (app/web/.git은 별도 판단) |
| re-title-fix comics/ + 기타 screenshots | ~60MiB | 전후 비교 기록, 재생성 가능 |
| sprites-front-backup 등 정면/옆모습 아트 | 0.8MiB | 반려 아트 |
| balance-qa(빈), art-audit, qa-staging, floor-evade(구 sim) | ~0.1MiB | 빈/대체됨 |

### node_modules 심링크 경고

실물은 `potbreaker-reels/node_modules` 하나(86.6MiB)뿐이고 11개 디렉터리가
심링크로 공유한다(re-single-button·keuda-bite·floor-evade-deploy·leap-fix·
adsense-content → reels 직행, consistency/frame-fix → re-single-button,
fix2 → frame-fix, overtime → leap-fix → overtime-art → overtime → newart →
overtime-art, art-audit → newart). **reels를 지우면 전 디렉터리의
스크린샷/테스트 도구(playwright)가 깨진다.** 통합본에 자체 node_modules
(또는 설치 스크립트)를 갖춘 뒤에야 정리할 수 있다.

## 남은 간극

- 번들 안 dead code: `pb-overtime-art-20261217` 구간 365,123B(4.8%)는
  newart가 같은 경로를 가로채 사실상 죽은 코드다. 제거하면 SHA가 바뀌고
  needle 전제가 흔들리므로, 제거는 별도 검증 배포로 분리해야 한다.
- 중복 이미지: data URI 78회 등장 중 고유 60개, 중복 등장 18회분 약 1.31MB가
  번들에 중복 저장돼 있다. dedupe도 별도 배포 + 전 화면 QA 대상.
- 열린 draft PR #16–#34(12/11–12/17 델타, 전부 라이브 반영·미머지)는 이 통합이
  머지되면 델타 아카이브로 대체된다. 구 기능 PR #9·#10·#11·#13·#14는 별도 판단.
- 델타 아카이브의 overtime 3종은 HTML 플레이스홀더 래퍼 원본이다(실물은 번들 내).
  베이스 + 2026-11 오버레이는 아카이브에 없고 정본 번들에만 있다.
- `env.ADSENSE_*` 변수는 라이브 설정에 없어 해당 분기는 비활성으로 추정된다.
  번들 말미 sourceMappingURL은 맵 파일 없는 dangling 참조다.
- 모듈 분해(이스케이프 층위·needle 결합·래핑 순서 때문에 고위험)는 하지 않았다.
