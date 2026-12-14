# potbreaker.com 인덱싱(SEO) 감사 + 수정 준비 — 2026-12-14

배포·병합·라이브 변경 없음. Floor 밸런스/능력 무변경. 기준: 라이브 Worker #242
(build `1a3c8f8c…`, v1.0.94). 증거: `evidence/audit.json`, `evidence/audit.txt`,
`evidence/audit2.txt` (curl/urllib 실측, 2026-12-14 KST).

## 결론 먼저

기존 상태가 이미 양호하다. 색인 대상 25페이지 전부 200, 자기참조
`https://potbreaker.com` canonical, 페이지별 고유 title/description, 우발적
noindex 없음, 전부 sitemap 수록, robots.txt 허용 + sitemap 참조. 이번 델타는
남은 구멍만 메운다.

## 페이지별 감사 결과 (라이브 실측)

색인 대상 25개: `/` `/en` `/ja` `/zh` `/ginkgo` `/ginkgo/en` `/ginkgo/ja`
`/ginkgo/zh` `/about` `/en/about` `/ja/about` `/zh/about` `/privacy`
`/en/privacy` `/ja/privacy` `/zh/privacy` `/floor` `/contact`
`/guide/pot-breaker-re` `/guide/ginkgo` `/guide/floor` `/guide/strategy`
`/world` `/faq` `/updates`.

정상 확인:

- 전부 200, canonical 정확히 1개·자기참조·https·apex(www 아님). 쿼리
  파라미터(`?utm_source=test`)에서도 canonical 유지.
- title/description 25개 전부 고유. meta robots는 `/ginkgo*`·`/floor`만
  `index,follow` 명시, 나머지는 없음(=기본 index,follow). noindex/nofollow 없음.
- hreflang: 홈·about 그룹 4개(ko/en/ja/zh), ginkgo 그룹 5개(+x-default, zh-CN).
- 내부 링크: 통합 상단 nav 전 페이지 존재, 가이드 칩에서 info 페이지 상호 연결,
  about에서 언어 변형 링크. 고아 페이지 없음(언어 변형은 hreflang+sitemap으로도 발견 가능).
- 없는 경로는 실제 404 (`/nonexistent-xyz-404check` → 404 text/plain, soft-404 아님).
  `/index.html` → 308 `/`. 대소문자 변형(`/About`) → 404.
- `/api/rankings`, `/api/ginkgo/rankings` → 200 JSON + `X-Robots-Tag: noindex` (정상).
- `/ads.txt` → `google.com, pub-7687564326575687, DIRECT, …` 정상.
  AdSense 스크립트: 홈/언어 홈/about 변형/contact/가이드/world/faq/updates 각 1개,
  `/ginkgo*`·`/floor`·`/privacy*` 0개 (규칙 준수).
- Google 소유확인 파일 `/google8d10f9aa7ec4e803.html` → 200.

발견한 문제:

1. `/guide`, `/guide/` → 404. 가이드 허브가 없음.
2. trailing-slash 중복 200: `/floor/` `/contact/` `/world/` `/faq/` `/updates/`
   `/guide/floor/` 등 P0 info 페이지와 floor (canonical은 정상이라 완화되지만
   중복 URL). 반면 `/about/` `/en/` `/ginkgo/` `/privacy/`는 308로 정상.
   `//about`, `/guide//floor`, `/floor//`도 200 중복.
3. `http://potbreaker.com/` → 308 없이 200 (https 강제 리다이렉트 없음).
   canonical이 https라 완화되지만 중복 호스트/스킴.
4. `https://www.potbreaker.com/` → TLS 핸드셰이크 후 연결 종료 (Worker에 닿지
   않음). www 중복은 없지만 www로 들어온 사용자는 실패. 델타만으로는 못 고침
   (아래 수동 단계 참조).
5. `/privacy` 언어 변형 4개: hreflang이 sitemap에만 있고 head에 없음.
   홈·about 그룹: head/sitemap 모두 x-default 없음.
6. OG: `/floor`·`/about` 변형 4개 전무, P0 info 8개 og:url 없음,
   `/en` `/ja` `/zh` og:url이 자기 페이지가 아닌 `https://potbreaker.com/`(한국어 홈).
   og:image·twitter:card 전 페이지 없음. favicon 링크 전무, `/favicon.ico` 404,
   `/favicon.svg` 404.
7. 구조화 데이터: P0 info 8개만 WebPage JSON-LD, 나머지 17개 없음.
8. 홈 title `POT BREAKER RE v1.0.94 · CBZP` — 버전 문자열뿐, 한국어 키워드 없음.
   `/floor` description 32자로 짧음.
9. `/health` → 200 JSON, X-Robots-Tag 없음 (sitemap 미수록이라 큰 문제는 아님).

## robots.txt / sitemap.xml (라이브)

- robots.txt 200: `User-agent: * / Allow: /` + sitemap.xml·sitemap.txt 참조.
  막는 것 없음 — 그대로 유지가 정답. `/api/`를 Disallow하면 크롤러가
  `X-Robots-Tag: noindex`를 못 봐서 오히려 불리하므로 Allow 유지.
- sitemap.xml 200: 25 URL 전부 수록, 절대 URL 정확, 404/noindex URL 없음,
  언어 그룹 alternate 포함. lastmod 없음 — 부정확한 날짜보다 없는 게 낫다고
  판단해 델타에서도 넣지 않음. sitemap.txt도 동일 25줄.

## 준비한 수정 (오버레이 델타)

`cloudflare/indexing-20261214.js` — 기존 nav/sixfix 오버레이와 같은 패턴
(`worker_default.fetch` 래핑, export 앵커 앞에 삽입, 페이지별 fail-closed).

- `/guide` 허브 신설: 고유 title/description/canonical/OG/JSON-LD(CollectionPage
  대신 WebPage), 통합 nav + 가이드 칩(가이드 홈 aria-current), 세 게임 공략·
  전략·세계관·FAQ·업데이트 내부 링크, info 페이지이므로 AdSense 스크립트 1개
  (기존 info 페이지와 동일). 기존 가이드 칩에 `가이드 홈` 링크 주입해 고아 방지.
- 알려진 26페이지의 trailing/duplicate-slash 변형 → canonical 경로로 308
  (쿼리 유지). http/www 요청이 Worker에 닿으면 https apex로 308.
- head 주입(없는 것만): meta robots `index,follow` 명시(기존 meta robots는
  제거 후 재주입 — 우발적 noindex 잔존 방지), favicon 링크, hreflang 보완
  (privacy 4개 전체 + 홈/about/privacy x-default), OG 7종 보완, twitter:card,
  JSON-LD(게임 9개 VideoGame, 나머지 WebPage). og:image는 라이브 200 확인한
  `https://potbreaker.com/_pb_inline/v217/0.webp` 재사용.
- 기존 og:url 정규화(`/en` `/ja` `/zh` → 자기 canonical), canonical 검증
  (1개·자기참조 아니면 교정, 2개 이상이면 원본 서빙 fail-closed).
- 니들 교체 2건(정확히 1회 매칭 실패 시 해당 페이지 원본 서빙):
  홈 title → `폿브레이커 RE | 기묘와 크다 부장의 사무실 미로 무료 브라우저 게임`,
  `/floor` description 확장.
- `/robots.txt`·`/sitemap.xml`·`/sitemap.txt` 명시 서빙: 단일 페이지 목록에서
  생성, 26 URL(/guide 포함), 언어 그룹 alternate + x-default, lastmod 없음.
  robots.txt 내용은 라이브와 동일.
- `/favicon.svg`·`/favicon.ico` → SVG(🪴) 200. `/health`·`/api/*`에
  `X-Robots-Tag: noindex` 보장(기존 있으면 유지), sitemap 제외 유지.
  제외 이유: API/health는 기계용 엔드포인트라 색인 가치가 없고 닉네임 등
  동적 데이터가 섞임. Jang이 색인 원하는 페이지는 하나도 noindex 안 함.

## 최종 의도 상태

- robots.txt: `Allow: /` + sitemap 2종 참조 (라이브와 동일).
- sitemap.xml/txt: 색인 26 URL 전부, alternate+x-default, lastmod 없음.
- canonical: 26페이지 전부 자기참조 `https://potbreaker.com<path>`,
  변형 URL은 308로 수렴, 쿼리는 canonical로 정리.
- AdSense 배치·통합 nav·게임 로직 무변경 (테스트로 카운트 고정).

## 빌드·적용 방법 (배포는 Jang 지시 후 별도)

```bash
cd ~/workspace/indexing-fix-20261214
node --check cloudflare/indexing-20261214.js
python3 scripts/build_indexing_worker.py \
  --base ~/workspace/potbreaker-sixfix/build/production-sixfix-v1.0.94.js \
  --delta cloudflare/indexing-20261214.js \
  --out build/production-indexing-v1.0.94.mjs
cp build/production-indexing-v1.0.94.mjs build/production-indexing-v1.0.94.js
node --check build/production-indexing-v1.0.94.mjs
node tests/staging-check.mjs   # ALL PASS 확인 후에만 배포 검토
```

빌드 스크립트는 베이스 SHA가 라이브 #242 `1a3c8f8c…`와 다르거나, 오버레이가
이미 있거나, nav/sixfix 니들이 없으면 거부한다. 현재 빌드 산출물:
`build/production-indexing-v1.0.94.{js,mjs}` 5,926,398 bytes,
sha256 `541f2b89ab6ddb62c16875046fe5ea6ff05f741d67ba5b3235cb8e341fdf0f0c`.
배포 시 기존 방식대로 Worker 새 버전으로 올리고 D1 바인딩·라우트 유지,
롤백은 #242. 배포 후 `/guide`, `/robots.txt`, `/sitemap.xml`, `/floor/`(308),
홈 title, `x-pb-indexing: 1` 헤더를 라이브 재확인할 것.

## 테스트 결과 (로컬 스텁 하네스, 신선한 라이브 감사와 대조)

`tests/staging-check.mjs` ALL PASS: 26페이지 전부 200, canonical 정확,
meta robots index,follow 1개, title/description 고유, OG 7종 각 1개·og:url 자기참조,
hreflang 그룹 완성(+x-default), favicon·JSON-LD 존재, 통합 nav 존재,
AdSense 카운트 라이브와 동일(신규 /guide만 info 규칙대로 1), 가이드 칩에서
/guide 링크, robots.txt 정확 일치, sitemap 26 URL 집합 일치·x-default 16개,
favicon 200, /health·/api X-Robots-Tag noindex, 미존재 경로 실제 404,
ads.txt 무변경, trailing/duplicate-slash·http·www 308 11건, 쿼리 canonical.
추가 확인(`evidence/staging-extra.txt`): sixfix 마커·nav 유지, HEAD /robots.txt 200.
`node --check` 델타·빌드 산출물 통과.

## Jang 수동 단계 (Search Console 등 — 대신 제출 불가)

1. Search Console에서 도메인 속성 `potbreaker.com` 확인(소유확인 파일
   `google8d10f9aa7ec4e803.html`이 이미 200이라 URL 접두어 속성
   `https://potbreaker.com/`도 가능). 속성이 없으면 먼저 등록·확인.
2. 배포 후 Sitemaps 메뉴에 `sitemap.xml` 제출
   (전체 URL `https://potbreaker.com/sitemap.xml`). 이미 제출돼 있으면
   재제출/새로고침으로 26 URL 인식 확인.
3. URL 검사로 핵심 페이지 색인 요청: `/`, `/guide`, `/ginkgo`, `/floor`,
   `/about`, `/guide/strategy` (하루 할당량 내). 나머지는 sitemap+내부 링크로 충분.
4. Cloudflare 대시보드: (a) SSL/TLS → Edge Certificates → Always Use HTTPS 켜기
   (http 200 중복의 근본 해결), (b) www 레코드/라우트 확인 — www를 apex로
   308하는 Redirect Rule 추가 또는 www DNS 제거 중 택1. 델타의 www/http 308은
   요청이 Worker에 닿을 때만 동작하는 보험이다.
5. 배포 1~2주 뒤 Search Console 색인 생성 보고서에서 "대체 페이지(canonical
   태그 있음)"·"리디렉션이 있는 페이지" 증가가 정상 범위인지, /guide 색인 여부 확인.

## 미확인 사항

- www 실패의 정확한 원인(DNS 부재 vs 인증서/라우트) — 이 환경은 프록시 경유라
  DNS 실측 불가. Cloudflare 대시보드 확인 필요.
- http 요청이 실제 Cloudflare에서 Worker에 어떤 scheme으로 전달되는지 —
  델타 308이 실효인지는 배포 후 라이브 확인 필요(그래서 Always Use HTTPS 병행 권고).
- og:image로 재사용한 webp의 실제 치수/내용 적합성(200·144,864 bytes만 확인).
  전용 OG 이미지(1200×630)가 생기면 교체 권장.
- Search Console 현재 색인 상태·제출 이력은 접근 불가라 미확인.
- 실기기 렌더링(/guide 허브 포함)은 미확인 — 마크업은 기존 info 페이지 패턴 복제.
