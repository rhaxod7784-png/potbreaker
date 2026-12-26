## 정본 소스 (2026-12-26 통합)

라이브(potbreaker.com v1.0.95)의 정본은 **`cloudflare/live/parts/worker.part-* (조립본 worker-live.js)`**다.
2026-12-26 라이브에서 수신한 바이트 그대로이며, SHA256·크기·베이스 체인은
`cloudflare/live/MANIFEST.json`에 있다. 기존 `cloudflare/worker.js`는
2026-12-05 보관본으로 현 라이브를 재현할 수 없으니 수정·배포 기준으로 쓰지 마라.

- **포맷 금지**: 정본 번들은 CRLF/LF 혼합이고 오버레이 델타가 정확한 문자열을
  전제(needle-checked)한다. 포매터나 줄바꿈 정규화를 돌리면 SHA가 깨진다
  (`.gitattributes`가 `cloudflare/live/*` 변환을 막는다).
- 재빌드: `node scripts/build.mjs` — 정본을 `build/worker.js`로 복사하고
  MANIFEST SHA와 대조해 불일치 시 실패한다.
- 검증: `node tests/smoke-consolidation.mjs` (오프라인),
  `python3 scripts/verify_live.py` (읽기 전용 라이브 대조: 번들 SHA·라우트·sitemap 28).
- 에셋: 번들에서 추출한 이미지 60개가 `cloudflare/assets/`에 base64 텍스트로 있다.
  `python3 scripts/extract_assets.py`로 복원·해시 검증한다.
- 델타 이력: `cloudflare/deltas/`에 라이브 체인 델타 24종이 배포 순서대로 있다.
- 배포: 새 오버레이 델타를 export 앵커 앞에 삽입하는 기존 방식을 유지하고,
  `scripts/deploy_one_exec.py`(한 번의 exec, 베이스 SHA 가드)로 배포한 뒤
  라이브를 다시 받아 정본과 MANIFEST를 함께 갱신한다. 배포는 Jang 승인 사항이다.
- 배경·인벤토리·obsolete 목록: `docs/consolidation-20261226.md`.

---

# POT BREAKER RE : CBZP — v1.0.0

> **운영 기준본:** `cloudflare/worker.js`는 2026-11-22에 Cloudflare에서 내려받은 실제 운영 Worker와 일치합니다. 이전 `scripts/build_worker.py`는 보관된 초기 버전을 생성하므로 운영 배포에 사용하지 마세요. 운영 동기화·검증 방법은 [`docs/production-source-of-truth.md`](docs/production-source-of-truth.md)를 따릅니다.

**CBZP 세계관의 사무실 미로 추격 게임.** 플레이어인 기묘가 NPC 크다 부장의 시야를 피하고 화분을 던져 먼저 명중시키면 승리합니다.

- **배포:** https://potbreaker.com (Cloudflare Workers `potbreaker`)
- **웹 게임:** [web/index.html](web/index.html) · **Python 게임 로직:** [web/game.py](web/game.py)
- **실행 방식:** 브라우저에서 Pyodide(WebAssembly)로 Python 게임 규칙을 실행하고 HTML Canvas로 렌더링
- **게임 조작:** 스마트폰 가로 화면 터치 / PC 방향키·WASD, Shift(벽 넘기), Space(화분 투척)
- **핵심:** 기묘 5초당 스택 1(최대 3), 크다 부장 화분 보유 시 벽 최대 3개 돌파·15초 재사용 대기, 파티션 시야 차단 없음, 바닥 화분 3개 항시 유지
- **테스트:** `python web/game.py` 및 `python -m pytest tests/test_potbreaker_re.py`
- **Worker 재생성:** `python scripts/build_worker.py` 후 `cloudflare/worker.js`를 Cloudflare Workers에 배포

**주의:** Python 엔진 실행에는 첫 접속 시 Pyodide 런타임 CDN 다운로드가 필요합니다. 오프닝 4컷과 승패 컷신은 1차 구현용 임시 그래픽입니다.

## 이전 버전 보존

기존 브라우저 게임을 Android WebView로 패키징한 **v0.16.0** 코드는 아래 문서와 `app/src/main/assets/index.html`에 보존했습니다. 이 APK는 v1.0.0 웹 게임과 별개입니다.

---

# POT BREAKER Android v0.16.0 — 레거시 버전

POT BREAKER 브라우저 게임을 **안드로이드 앱으로 설치할 수 있도록 WebView로 패키징한 프로젝트**입니다.

현재 정규 버전은 **v0.16.0**입니다.

## 프로젝트 정보

- 앱 이름: `POT BREAKER`
- 패키지명: `com.potbreaker.game`
- 버전명: `0.16.0`
- 버전 코드: `1600`
- 최소 Android SDK: 23
- Target / Compile SDK: 35
- 화면 방향: 가로모드
- 게임 본체: `app/src/main/assets/index.html`
- 인터넷 연결: 기본 플레이에는 필요 없음
- 진동: Android 네이티브 진동 브리지 사용

## 저장소를 클론하는 방법

```bash
git clone https://github.com/rhaxod7784-png/potbreaker.git
cd potbreaker
```

기본 브랜치인 `main`에 Android Studio 프로젝트 전체가 들어 있으므로 별도 브랜치 전환 없이 바로 열 수 있습니다.

## Android Studio에서 실행

1. Android Studio 실행
2. **Open** 선택
3. 클론한 `potbreaker` 폴더 선택
4. Gradle Sync 완료까지 대기
5. 에뮬레이터 또는 Android 기기 연결
6. 상단의 **Run ▶** 실행

## APK 만들기

Android Studio에서:

**Build → Build APK(s)**

Debug APK 경로:

```text
app/build/outputs/apk/debug/app-debug.apk
```

또는 Windows PowerShell에서:

```powershell
./build-apk.ps1
```

## 주요 폴더

```text
app/
├─ build.gradle
└─ src/main/
   ├─ AndroidManifest.xml
   ├─ assets/
   │  └─ index.html        # POT BREAKER 게임 본체
   ├─ java/com/potbreaker/game/
   │  └─ MainActivity.java # Android WebView 및 네이티브 연동
   └─ res/
      ├─ drawable/
      └─ values/
```

## 승리 기록 저장

Android 앱에서 생성된 승리 기록은 WebView의 `localStorage`에 저장됩니다.

브라우저에서 플레이한 기존 WIN 기록과 Android 앱의 WIN 기록은 서로 다른 저장소를 사용하므로 자동으로 이전되지 않습니다.

앱 데이터 삭제 또는 앱 제거 시 Android 앱 내부의 기록도 삭제될 수 있습니다.

## 버전 관리 기준

이 프로젝트는 `vMAJOR.MINOR.PATCH` 형식을 사용합니다.

- **MAJOR**: 기존 호환성을 깨는 전면 변경
- **MINOR**: 새 기능·새 시스템 추가
- **PATCH**: 버그 수정, 감도·수치·UI·BGM·밸런스 조정

모든 릴리스는 `CHANGELOG.md`에 다음 항목을 기록합니다.

- Release type
- Date
- Changed
- Fixed
- Code
- Reason
- Compatibility

## 현재 개발 기준

- 브라우저 게임 기준선: `v0.15.0`
- Android 설치 패키징 추가: `v0.16.0`

