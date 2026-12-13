# Potbreaker Ginkgo #2/#3 분석 (2026-12-13, 조사만 — 배포/수정 없음)

- 라이브: `potbreaker.com/health` = v1.0.94, database true (2026-12-13 09:20 UTC curl).
- 빌드: `~/workspace/potbreaker-nav-fix/build/production-navigation-v1.0.94.js`
  SHA-256 `5d274b12bf40499266557c2809f618e206c085fa5ea9bd12886c8002e4c03114` (지시된 5d274b12…와 일치).
- 수집물(curl 텍스트, 라이브 브라우저 아님): `/ginkgo` 315,313B,
  `/modules/ginkgo/main.js?gfix=220` 17,448B, `/modules/ginkgo/board-view.js` 1,413B,
  `/modules/ginkgo/local-engine.js?gfix=220` 4,280B.
- 주의: 빌드 안에는 모듈 문자열이 이스케이프된 자산 + 런타임 패치층(ginkgo-tap-fix 등)이 섞여 있어
  빌드 파일 직접 needle 치환은 위험하다. 아래 패치는 **서빙 응답 문자열** 기준이며,
  nav 오버레이(`cloudflare/navigation-20261213.js`)의 fetch 래퍼에서 적용하는 형태다.

---

## #2 깅코트리 만화 잘림

### DOM
```
nav#pb-site-nav (오버레이, sticky, 모바일 ≤700px: --pb-nav-h:98px / 그 외 54px)
div.viewport > div.stage#ginkgo-stage > header.topbar(absolute) + main.container
  section#intro.intro-screen[hidden] > div.intro-layout
    figure.intro-art > img.intro-comic-image  (data-URI WebP 600×600, 1:1, 95,808B)
    aside.intro-panel (제목/난이도/#begin/#intro-back/도움말)
```
화면 전환은 `ScreenLayoutModule`이 body에 `is-ginkgo-subview`(home 아님)/`is-playing`(play)을 토글.

### 원인 1 (핵심, nav 상호작용): `.viewport`가 nav 높이만큼 아래로 밀림
- 오버레이 CSS: `.viewport[style],div.viewport{top:var(--pb-nav-h)}`
- 본문 CSS(footer shell): `.viewport{position:relative!important; … height:calc(100dvh - var(--pb-footer-h))!important; overflow:hidden!important}`
- `position:relative` + `top:98px`(모바일)이면 레이아웃 박스는 그대로 두고 **시각적으로만 98px 아래로 이동**한다.
  nav(98px, 흐름 안) + viewport 이동(98px) = stage가 화면 상단에서 196px 지점에서 시작.
  오버레이의 `.viewport{height:calc(100dvh - var(--pb-nav-h))!important}`는 마지막 `<style id="pb-site-nav-css">`라
  portrait-coarse 규칙과 같은 특이도·`!important`에서 이기지만, `top` 오프셋은 상쇄되지 않는다.
- 결과: 만화·패널 하단(시작 버튼)이 폴드 아래로 밀리고, 스크롤하면 sticky nav가 만화 상단을 덮는다 → "잘림"으로 체감.

### 원인 2: 세로 폰(coarse)에서 만화가 32vh 행에 갇힘
`@media(orientation:portrait) and (pointer:coarse)`:
```css
.intro-layout{height:100%!important;grid-template-columns:minmax(0,1fr)!important;
  grid-template-rows:minmax(0,32vh) minmax(0,1fr)!important;padding:56px 10px 10px!important}
.intro-art{height:100%!important;max-height:32vh!important}
.intro-comic-image{width:100%!important;height:100%!important;object-fit:contain!important}
.intro-panel{min-height:clamp(250px,36vh,300px)!important;max-height:calc(100% - 32vh - 8px)!important;overflow:auto!important}
```
- 이미지는 `object-fit:contain`이라 픽셀 자체가 잘리지는 않지만, 1:1 만화가 가로로 긴 32vh 박스에
  레터박스로 축소된다(4컷 대사 판독 불가 수준). 상단 `padding:56px`는 absolute topbar 자리.
- 기존 구제책 `<style id="pb-narrow-ginkgo-fix">`는 intro를 자연 높이·스크롤 가능하게 만들지만
  `@media(max-width:700px) and (orientation:portrait) and (pointer:fine)` — **실제 폰(coarse)이 제외**돼 있다.
- 작은 화면에서는 행 합이 넘쳐 `overflow:hidden`인 `.intro-screen/.container/.stage`에 패널 하단이 잘린다.

### 수치 재현 (CSS 산술, 실기기 아님)
| 뷰포트 | nav | stage 높이 | 만화 박스 | 비고 |
|---|---|---|---|---|
| 390×844 coarse 세로 | 98 | min(844−footer135, nav max-h 746)=709, top 이동 +98 → 시작 y=196 | 370×270(32vh), 이미지 270×270 | 패널 하단 ≈ y 822+, 폴드 경계/스크롤 시 nav가 상단 가림 |
| 360×640 coarse 세로 | 98 | 640−102=538, 시작 y=196 | 340×205, 이미지 205×205 | 내용 205+8+패널 min 250=463 ≤ 가용 472로 간신히, 하단은 폴드 아래 |
| 320×568 coarse 세로 | 98 | nav max-h 470으로 캡 | 300×182 | 182+8+250=440 > 가용 404 → 36px 넘침, overflow:hidden에 잘림 |
| 844×390 coarse 가로 | 54 | min(390−72, 56.25vw)=318, top 이동 +54 | 66% 열 ≈365×266, 이미지 266×266 | 잘리진 않으나 작고 아래로 밀림 |
| 데스크톱 1280×720 fine | 54 | 720−72=648→16:9 캡 | 이미지 ≈ 정사각 contain | top 이동 +54만큼 하단 여백 소실 |

footer: `--pb-footer-h:clamp(72px,9vh,104px)`, ≤700px에서 `clamp(96px,16vh,136px)`.
`.container` 최종 규칙 `inset:0;width:100%;height:100%`(초기 `inset:11%…`를 덮음).

### 패치 (오버레이 CSS 끝에 추가; `/ginkgo*`에서만 주입하거나 아래처럼 스코프)
```css
/* sixfix #2: undo nav top-shift on ginkgo + scrollable intro on portrait phones */
body:has(#ginkgo-stage) .viewport{top:auto!important}
@media (max-width:900px) and (orientation:portrait){
  body:has(#intro:not([hidden])) .viewport{height:auto!important;min-height:0!important;overflow:visible!important}
  body:has(#intro:not([hidden])) .stage{width:100%!important;height:auto!important;max-height:none!important;max-width:none!important;aspect-ratio:auto!important;overflow:visible!important}
  body:has(#intro:not([hidden])) .container{position:relative!important;inset:auto!important;width:100%!important;height:auto!important;overflow:visible!important}
  body:has(#intro:not([hidden])) .intro-screen{position:relative!important;inset:auto!important;height:auto!important;overflow:visible!important;padding:12px!important}
  body:has(#intro:not([hidden])) .intro-layout{height:auto!important;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:none!important;gap:12px!important;padding:0!important}
  body:has(#intro:not([hidden])) .intro-art{height:auto!important;max-height:none!important}
  body:has(#intro:not([hidden])) .intro-comic-image{width:100%!important;height:auto!important;max-height:none!important;object-fit:contain!important}
  body:has(#intro:not([hidden])) .intro-panel{height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important}
}
@media (orientation:landscape) and (max-height:500px) and (pointer:coarse){
  /* 짧은 가로 화면: 만화를 자르지 말고 페이지 스크롤로 전부 보이게 (위 portrait 블록과 동일 규칙 재사용 가능) */
  body:has(#intro:not([hidden])) .viewport{height:auto!important;overflow:visible!important}
  body:has(#intro:not([hidden])) .stage{width:100%!important;height:auto!important;max-height:none!important;max-width:none!important;aspect-ratio:auto!important;overflow:visible!important}
  body:has(#intro:not([hidden])) .container{position:relative!important;inset:auto!important;height:auto!important;overflow:visible!important}
  body:has(#intro:not([hidden])) .intro-screen{position:relative!important;inset:auto!important;height:auto!important;overflow:visible!important;padding:12px!important}
  body:has(#intro:not([hidden])) .intro-layout{height:auto!important;max-width:min(92vw,560px);margin:0 auto;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:none!important;gap:12px!important;padding:0!important}
  body:has(#intro:not([hidden])) .intro-art{height:auto!important;max-height:none!important}
  body:has(#intro:not([hidden])) .intro-comic-image{width:100%!important;height:auto!important;max-height:none!important}
  body:has(#intro:not([hidden])) .intro-panel{height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important}
}
```
- `:has(#intro:not([hidden]))`로 스코프해 home/play/end/rankings 레이아웃을 건드리지 않는다
  (기존 `pb-narrow-ginkgo-fix`는 `is-ginkgo-subview` 스코프라 end/rankings에서 container가 무너질 수 있는 결함이 있음).
- topbar(absolute, height:8%)는 stage 높이가 auto가 되면 언어 선택기가 만화 위에 겹칠 수 있다.
  intro 표시 중에는 `.topbar`를 `position:relative;height:auto`로 흐름에 넣거나, 겹침을 실기기에서 확인할 것(리스크 참조).

---

## #3 변신이 한 번에 안 되고 버벅/엇갈림

### 렌더 루프 실측 (서빙 JS)
- `main.js`: `localTimer=setInterval(()=>{localEngine.step();renderLocalState();},50)` — 20회/초, vsync 비동기.
- `renderLocalState()`는 매번 무조건: `paintStates(local.cells)`(91셀 전부 className 대입) +
  score/combo/timer `textContent` 대입 3회 + lock 피드백 토글 검사.
- `board-view.js render(phases)`: `phases.forEach(... cells[index].className = 'tree leaf0|leaf1|fruit2|fruit3')`
  — **변경 여부 검사 없음**. 91개 `<button class=cell><span.trunk><span.tree>` 구조, 보드 13×7=91.
- 탭 경로: `renderLocalState()`를 **연속 2회** 호출(`renderLocalState();\n renderLocalState();`),
  이후 서버 응답 `update()`가 또 전체 렌더. poll 타이머는 설정되지 않음(로컬 엔진이 주도).
- 엔진: 틱마다 **전 셀**이 단계 전이(0→1, 1→2/0, 2→3, 3→0). 간격 normal 3000/hard 2000/very_hard 1000ms.
  즉 변신 순간 91셀 전부 클래스 변경 = 크기(top/height/width)·border-radius·radial-gradient 배경·
  box-shadow·`:after` content 동시 변경.
- **`.tree`에 transition/animation 없음** (transition은 버튼 .12s, lock-message .16s, #hitFlash .25s뿐).
  따라서 엇갈림은 CSS 전환이 아니라 페인트 비용이다: 회전된 stage
  (`body.is-playing .stage{transform:translate(-50%,-50%) rotate(90deg)}`, 세로 coarse) +
  `container-type:size` 안에서 91개 그라디언트/그림자를 다시 칠하면 모바일 GPU 래스터 타일이
  순차 완료돼 보드 일부씩 바뀌어 보인다. 여기에 50ms마다 HUD 타이머 텍스트 리페인트가 겹쳐 프레임 예산을 계속 먹는다.
- 레이아웃 읽기(offsetWidth 등)는 없음 — 강제 동기 레이아웃은 원인이 아니다.

### 패치 A: board-view.js — diff 렌더 (변경된 셀만, 한 JS 태스크에서 일괄)
needle (서빙 board-view.js에서 유일, 1회):
```js
  render(phases) {
    this.mount();
    phases.forEach((phase, index) => {
      if (this.cells[index]) this.cells[index].className = `tree ${['leaf0', 'leaf1', 'fruit2', 'fruit3'][phase] || 'leaf0'}`;
    });
  }
```
replacement:
```js
  render(phases) {
    this.mount();
    const names = ['leaf0', 'leaf1', 'fruit2', 'fruit3'];
    for (let index = 0; index < phases.length; index++) {
      const cell = this.cells[index];
      if (!cell) continue;
      const next = `tree ${names[phases[index]] || 'leaf0'}`;
      if (cell.className !== next) cell.className = next;
    }
  }
```

### 패치 B: main.js — renderLocalState 중복 제거 (셀/HUD 변경 시에만 DOM 쓰기)
needle (서빙 main.js에서 유일, 1회): `function renderLocalState(){ … }` 전체(아래 원문).
```js
function renderLocalState(){
 if(!localEngine)return null;
 const local=localEngine.state();
 paintStates(local.cells);
 $("score").textContent=local.score;
 $("combo").textContent=local.combo;
 $("timer").textContent=(Math.max(0,local.remaining_ms)/1000).toFixed(1);
 if(Boolean(local.locked)!==localLockShown){localLockShown=Boolean(local.locked);showFeedback(localLockShown?tr.locked:"");}
 if(local.phase==="finished")finishGame({...local,done:true});
 return local;
}
```
replacement (규칙/점수/틱 판정 불변; 표시만 dedupe):
```js
function renderLocalState(){
 if(!localEngine)return null;
 const local=localEngine.state();
 const cellsKey=local.cells.join("");
 if(cellsKey!==renderLocalState._cells){renderLocalState._cells=cellsKey;paintStates(local.cells);}
 if(local.score!==renderLocalState._score){renderLocalState._score=local.score;$("score").textContent=local.score;}
 if(local.combo!==renderLocalState._combo){renderLocalState._combo=local.combo;$("combo").textContent=local.combo;}
 const timerText=(Math.max(0,local.remaining_ms)/1000).toFixed(1);
 if(timerText!==renderLocalState._timer){renderLocalState._timer=timerText;$("timer").textContent=timerText;}
 if(Boolean(local.locked)!==localLockShown){localLockShown=Boolean(local.locked);showFeedback(localLockShown?tr.locked:"");}
 if(local.phase==="finished")finishGame({...local,done:true});
 return local;
}
```
- 주의: `update()`(서버 스냅샷)는 `paintStates`를 직접 호출하므로 dedupe 캐시와 어긋날 수 있으나,
  패치 A의 diff 렌더가 실제 DOM 쓰기를 막아 안전하다. 캐시는 표시 최적화일 뿐 상태 판정에 쓰이지 않는다.
- 탭 이중 렌더 needle `renderLocalState();\n renderLocalState();`(유일) → `renderLocalState();`로 줄이는 것도 가능하나,
  패치 B 이후 무해하므로 선택 사항.
- 50ms 인터벌은 유지(틱 감지 지연·0.5초 락 피드백 반응성). dedupe 후 틱 사이 렌더는 DOM 쓰기 0회.

### 패치 C: 페인트 격리 CSS (오버레이 CSS에 추가)
```css
/* sixfix #3: isolate per-cell paint so a 91-cell phase flip rasters as one batch */
#board{contain:layout paint}
#board .cell{contain:size layout paint style}
#board .tree{transition:none!important;animation:none!important}
```
- `contain:size`는 셀 크기가 grid 트랙으로 정해지고 내부가 전부 absolute라 안전하다.
- 2단계(그래도 엇갈리면, 시각 변화 감수): `body.is-playing .tree{box-shadow:none}` +
  `body.is-playing .cell{background:#f7e08a}`로 그라디언트/그림자 페인트 제거. 기본 패치에는 넣지 않음.

### 오버레이 적용 형태 (fetch 래퍼 확장)
현재 래퍼는 `text/html`만 처리하고 나머지를 그대로 반환한다. html 검사 **앞**에 모듈 분기를 넣는다:
```js
const path = new URL(request.url).pathname;
if (request.method === "GET" && response.status === 200 &&
    (path === "/modules/ginkgo/board-view.js" || path === "/modules/ginkgo/main.js")) {
  let js = await response.text();
  const before = js;
  if (path.endsWith("board-view.js")) js = js.replace(BOARD_NEEDLE, BOARD_REPLACEMENT);
  else js = js.replace(RENDER_NEEDLE, RENDER_REPLACEMENT)
              .replace('from "./board-view.js";', 'from "./board-view.js?gfix=221";');
  if (js === before) return new Response(before, {status: response.status, headers: response.headers}); // fail-closed
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  headers.set("cache-control", "no-store, max-age=0");
  return new Response(js, {status: response.status, headers});
}
```
캐시 버스트: html needle `/modules/ginkgo/main.js?gfix=220`(서빙 html 유일) → `?gfix=221`.
모듈 응답은 이미 `cache-control: no-store`라 쿼리 버스트는 보조 수단.

### needle 유일성 (서빙 응답 기준, 2026-12-13 curl)
| needle | 위치 | 횟수 |
|---|---|---|
| `@media(max-width:700px) and (orientation:portrait) and (pointer:fine)` | /ginkgo html | 1 |
| `<style id="pb-narrow-ginkgo-fix">` | /ginkgo html | 1 |
| `/modules/ginkgo/main.js?gfix=220` | /ginkgo html | 1 |
| `.viewport{height:calc(100dvh - var(--pb-nav-h))!important}` | /ginkgo html(오버레이) | 1 |
| `render(phases) {…}` 전체 블록 | board-view.js | 1 |
| `function renderLocalState(){…}` 전체 | main.js | 1 |
| `localTimer=setInterval(()=>{if(localEngine&&!finishShown){localEngine.step();renderLocalState();}},50);` | main.js | 1 |
| `renderLocalState();\n renderLocalState();` | main.js | 1 |
| `from "./board-view.js";` | main.js | 1 |

빌드 파일 안에서는 같은 문자열이 이스케이프/중복(예: intro-layout 규칙 5회, `</head>` 58회)이라
빌드 직접 치환이 아닌 서빙 응답 치환 + 횟수 검증을 권장한다.

---

## 리스크
1. `:has()` 미지원 구형 브라우저에서는 #2 portrait 블록이 통째로 무시돼 현 상태 유지(악화 없음).
2. intro 자연 높이화 시 topbar(언어 선택) absolute 겹침, footer/extra-help 노출 순서 변화 — 실기기 확인 필요.
3. 가로 짧은 화면 블록은 intro를 스크롤 페이지로 바꿔 시작 버튼 위치가 아래로 감(잘림보다는 낫지만 UX 변화).
4. `contain:size`는 셀 내부 absolute 요소가 셀 밖으로 나가는 연출이 생기면 잘린다(현재 없음: trunk/tree/:after 전부 내부).
5. dedupe 캐시는 모듈 재시작 시 초기화되지 않지만, 새 게임 시작 시 `update(data)`/`renderLocalState()` 첫 호출에서
   cellsKey가 달라져 정상 페인트된다. 동일 보드·동일 점수로 재시작하는 극단 케이스에서는 HUD가 이전 값과 같아 생략돼도 표시값이 동일하다.
6. 게임 규칙·점수·틱·락(0.5초)·서버 판정은 건드리지 않음. 표시 경로만 변경.

## 검증 방법 (배포 후/스테이징)
1. curl: `/ginkgo`에 sixfix CSS 포함, `gfix=221` 참조; board-view/main 응답에 diff/dedupe 코드 포함, needle 잔존 0.
2. 실기기/에뮬레이션: 390×844·360×640·320×568 세로, 844×390 가로에서 intro 만화 전체(4컷 대사) 스크롤로 확인,
   시작 버튼 도달 가능, nav가 만화를 덮지 않음. home/end/rankings 레이아웃 회귀 확인.
3. 플레이: very_hard(1초 틱)에서 변신이 보드 전체 동시 전환되는지 육안 + 화면 녹화 프레임 확인.
   콘솔에서 MutationObserver로 `.tree` class 변경 횟수 계측 시 틱 사이 0회, 틱 순간 최대 91회/1태스크여야 한다.
4. 점수/콤보/락/종료/랭킹 등록 스모크 테스트(normal·hard·very_hard 각 1판), 오프라인 모드 1판.
5. 롤백: 오버레이 이전 Worker 버전으로 복귀하면 CSS/모듈 패치가 함께 사라진다(데이터 변경 없음).
