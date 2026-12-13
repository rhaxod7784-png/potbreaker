# Potbreaker Floor #4·#5·#6 분석 (배포·수정 없음)

- 범위: (4) 왕/보유자 식별, (5) 특수능력 사용성, (6) 밸런스. 다른 이슈는 건드리지 않음.
- 근거: 2026-12-13 KST `curl https://potbreaker.com/floor` 로 받은 서빙 HTML 1,547,546바이트(인라인 CSS/JS, 이미지 data URI 포함)에서 로직 추출. 라이브 브라우저 검수는 하지 않았으므로 390px 실측이 아니라 CSS 규칙 기반 추정임.
- 핵심 규칙은 변경 제안에서 제외: 11×11, 4진영, 왕 중앙 (5,5), 30바퀴, 10초, 폰6+나이트3+퀸1, 가호 추가턴4+폰추가2, 능력 4종.
- 시뮬레이션: 같은 폴더 `floor-sim.js` (Node, `node floor-sim.js 2400 20261213`).

## 현재 로직 요약 (서빙 코드에서 추출)

- 공격표: 폰→폰·왕·퀸(나이트 불가), 나이트→폰·나이트, 왕 보유 말→나이트·퀸(폰 불가), 퀸→왕/나이트 강등(대상은 가까운 빈칸으로 밀리고, 왕은 중앙/가장 가까운 빈칸 복귀). 폰만 중립 왕 차지, 호는 퀸 희생 시 나이트로 차지 가능.
- 능력: 기묘 폰·나이트 2배 이동+적 뛰어넘기 2회(폰 공격은 인접만), 크다 폰 연속 공격 1회, 이 대리 내 폰과 자리 교체 1회, 호 퀸 희생·나이트 왕 공격 1회.
- 가호: 중앙 7×7(왕 칸 제외) 숨은 칸에 추가턴 4 + 폰추가 2. 왕 보유 진영은 발동 불가(아이템 잔류).
- 승리: 30바퀴 종료 시 보유 진영, 없으면 첫 차지까지 연장. 선공 무작위.
- AI 점수(`aiScore`): 왕 공격 +1200, 퀸 +85, 나이트 +32, 폰 +12, 왕 강등 +330, 나이트 강등 +35, 폰(및 호 나이트) 왕 접근 칸당 +25, 기타 +6, 폰 중앙 보너스, 보유자 도주 칸당 +3, 호 능력 −100, 기묘 능력 −10, 이 교체 −4, 최근 사용 말 −5, 이동 후 보유자 위험 −430/안전 +65, 이동한 말 위협 시 퀸 −55/나이트 −23/폰 −8, 무작위 +0~1.2.

---

## #4 왕/보유자가 안 보이는 이유

1. **보유자 표시가 작고 겹침**: `.cell.crown-holder:before{content:"♛";left:1px;top:-6px;...}` — 왕관 글리프가 칸 위로 −6px 튀어나와 잘리기 쉽고, 같은 자리(좌상단)의 `P1`~`P4` 팀 마크(`.team-mark{left:1px;top:1px;z-index:4}`)와 겹침. 390px에서 칸은 대략 29~33px라 글리프·마크·캐릭터 그림이 한 칸에 몰림.
2. **퀸 배지가 왕과 같은 글리프**: `.cell.piece-queen:after{content:'♛ Q'}` — 퀸 4개가 전부 ♛를 달고 있어 "♛ = 왕" 신호가 희석됨. 나이트는 `♞ N`.
3. **색 충돌**: 보유 칸은 금색 배경인데 3P(team-2) 진영색도 금색(`--team:#d2a71b`, soft `#fff0b5`)이라 3P 말 전체가 보유자처럼 보일 수 있음. 반대로 보유자가 어느 진영인지는 금색이 덮어써서 오히려 약해짐(팀색 테두리 `box-shadow`가 보유자 규칙에 덮임).
4. **상시 상태 표시가 약함**: 보유 진영은 사이드바 `#piecesLeft`의 작은 글자 `왕 2P · 말 8:7:...`와, 현재 차례 진영이 보유자일 때만 붙는 battleStatus의 `· 왕 보유`뿐. 모바일에서는 사이드바가 보드 아래로 밀려 한눈에 안 들어옴.
5. 중립 왕 자체는 `♛` 엠블럼(clamp 24~45px)+금색 칸으로 상대적으로 낫지만, "주인 없음/폰으로 차지" 상태 문구가 보드 근처에 상시 없음.

### 제안 (아래 패치 A·B)
- 보드 위 상시 배너 `#crownStatus`(최소 높이 44px, 16px 볼드): `♛ 왕 보유: 2P 호 사원` / `♛ 왕: 중앙 (주인 없음) · 폰으로 차지`, 보유 시 진영색 배경.
- 보유 칸: 흰색+진영색 이중 테두리 + 금색 외곽, 칸 안쪽 상단 중앙에 `♛ 왕` 알약 배지(10px, 진홍 배경). 나이트 보유 시 `♞ N` 배지는 억제.
- 퀸 배지 `♛ Q` → `♕ Q`로 교체해 ♛는 왕 전용으로.

## #5 특수능력이 쓰기 어려운 이유

1. **버튼이 나타났다 사라짐**: `#abilityBtn`은 비활성일 때 사이드바(모바일에선 보드 아래, 화면 밖)에 있다가, 조건이 맞으면 `position:fixed;bottom:12px`로 점프함. "능력 버튼이 어디 있는지" 학습이 안 됨.
2. **비활성 이유를 안 알려줌**: `skillHint`는 `말을 선택하세요` / `능력 버튼 → 빛나는 칸` / `빛나는 칸을 누르세요` 3종뿐. 실제로는 캐릭터마다 선택 조건이 다름 — 기묘: 폰·나이트만, 크다: **공격 가능한 폰**만, 이: 다른 폰이 있어야 함, 호: **나이트**+퀸 생존. 퀸을 골라놓고 버튼이 회색이면 이유를 알 수 없음.
3. **능력 대상이 일반 이동과 구분 안 됨**: armed 상태에서도 같은 `hint`(초록 점)/`attack`(빨강) 클래스만 씀. 기묘의 2배 목적지, 호의 왕 공격 칸이 일반 칸과 똑같아 보임. 크다는 armed해도 화면이 **전혀 안 바뀜**(같은 공격 칸).
4. **호 희생 경고 없음**: 왕 칸을 누르면 퀸이 즉시 사라짐. armed 문구에도 희생 경고가 없음.
5. **크다 2번째 공격 종료법이 숨음**: 안내 문구는 있으나 종료 버튼이 없고, 같은 폰을 다시 눌러야 종료됨(버튼은 combo 중 비활성).
6. **조용한 취소**: armed 상태에서 다른 내 말을 누르면 능력만 풀리고 피드백 없음. 10초 타이머는 그동안 계속 흐름.
7. 스포트라이트(`#spotName`)는 선택한 말이 아니라 현재 차례 캐릭터만 표시하고 역할(폰/나이트/퀸)도 안 보여줌. `#selectedLabel`은 `display:none`.

### 제안 (아래 패치 C·D)
- 모바일에서 능력 버튼+힌트를 하단 고정 도크로 상시 표시(버튼 최소 56px, 힌트는 그 위 알약). 비활성 상태도 같은 자리에서 이유 표시.
- 단계형 힌트: `① 내 나이트 선택 → ② 능력 버튼 (퀸 필요)` / 잘못 고르면 `나이트를 선택하고 퀸이 살아 있어야 합니다` / armed 시 `보라색 ✦ 왕을 누르면 퀸을 희생하고 차지`.
- 능력으로만 가능한 칸에 `ability-target` 클래스(보라 테두리+✦): 기묘는 일반 이동에 없는 목적지만, 크다는 공격 칸, 이는 교체 폰, 호는 왕 칸만.
- 크다 연속 공격 중 버튼을 `⚔ 연속 공격 종료`로 활성화.
- 다른 말 선택 시 `능력을 취소했습니다` 피드백.

---

## #6 밸런스: AI-vs-AI 시뮬레이션

### 방법과 한계
- 서빙 로직을 Node로 재구현: 배치, 이동/공격/강등/밀어내기, 왕 복귀, 가호(추가턴 체인·폰 스폰 위치), 능력 4종, AI 점수 가중치, 최근 말 페널티, 무작위 선공·아이템 위치까지 동일. 위협 판정만 동등한 빠른 판정으로 교체(같은 시드 240판 결과 완전 일치로 검증).
- 캐릭터×좌석 편향을 분리하려고 24개 순열을 균등 배정. 라이브는 사람이 0번 좌석(아래)+AI 3명이라, 이 수치는 "AI끼리" 기준임. 사람 실력·10초 시간초과는 미반영. 크다 AI는 2번째 공격이 있으면 항상 실행(사람은 종료 가능).
- 표본 오차: n=2400에서 승률 ±약 0.9%p, n=600에서 ±약 1.8%p. 같은 시드라도 가중치를 바꾸면 전개가 갈라지므로 n=600에서 3%p 미만 차이는 노이즈로 볼 것.

### 베이스라인 (라이브 가중치, n=2400)
| 캐릭터 | 승률 | 첫 차지 | 보유 턴/판 | 능력 사용/판 (평균 라운드) | 가호 획득/판 |
|---|---|---|---|---|---|
| 기묘 | 20.8% | 59.8% | 28.3 | 2.00 (0.5) | 1.17 |
| 크다 | 20.2% | 2.4% | 19.2 | 0.91 (9.9) | 1.33 |
| 이 대리 | 17.9% | 0.2% | 16.8 | 1.00 (2.7) | 1.29 |
| 호 사원 | **41.0%** | 37.7% | **44.5** | 0.96 (4.5) | 1.02 |

- 좌석 승률: 아래(0P, 사람 자리) 22.6 / 위 28.5 / 왼쪽 28.1 / 오른쪽 20.7 — **좌석 편향 7.8%p**. 원인은 배치가 회전 대칭이 아님: 위·오른쪽 진영 행이 회전 대칭 위치보다 1칸 밀려 있음(폰 행 3~8, 후열 4~7을 네 방향에 그대로 복사). 기하학적으로는 대칭이어야 하므로 구조적 버그에 가까움.
- 첫 차지 평균 2.64바퀴, 차지 횟수 평균 7.09회/판(왕이 계속 바뀜), 마지막 차지 평균 15.5바퀴. 판 길이 중앙값 124턴, 연장전 0.7%, 미종료 1/2400(연장전 교착 가드 도달).
- 기묘는 첫 차지 60%지만 승률은 21%: 능력 2회를 평균 0.5바퀴에 다 써서 초반 러시에 소진, 보유자는 폰이라 약함. 호는 나이트 보유자(2칸 이동, 나이트·퀸 공격 가능)가 강해서 보유 턴이 압도적.
- 이 대리는 교체 1회를 평균 2.7바퀴에 무조건 사용(초반에 퀸/나이트를 앞으로 바꿔 노출) — 아래 변형에서 보듯 이게 손해.
- 가호: 추가턴 평균 3.22/4개, 폰추가 1.59/2개 발동. 보유 진영은 못 받으므로 호가 가장 적게 받음. 가호 제거 진단(n=1200): 호 47.3%로 더 강해지고 판은 짧아짐(120.5턴), 차지 6.05회 — 가호는 약자 보정 역할을 하고 있음. 개수 변경은 핵심 규칙이라 제안하지 않음.

### 변형 실험 (방향 확인용)
| 변형 | n | 기묘/크다/이/호 승률 | 비고 |
|---|---|---|---|
| 배치 회전 대칭화(위·오른쪽 1칸 이동) | 600 | 19/21/17/43, 좌석 24.3/24.8/26.7/24.2 | **좌석 편향 해소** |
| 호 나이트 접근 가중치 25→12 | 600 | 25/23/21/31 | 단, AI 호 능력 사용 0.96→0.26회, 기묘 첫 차지 91% |
| 이 교체 페널티 −4→−35 (지연 사용) | 600 | 18/18/28/36 | 교체 평균 2.7→7.9바퀴, 이 승률 급등 |
| 크다 능력 보너스 +25 | 600 | 19/23/17/40 | 사용 0.91→0.96, 평균 9.9→5.6바퀴 |
| 기묘 능력 페널티 −10→−20 | 600 | 20/21/16/43 | 단독 효과 작음 |
| 왕 공격 1200→600, 위험 −430→−700 | 1200 | 17/18/11/54 | **기각**: 소극적 차지 → 호 독주, 연장전 증가 |
| 왕 강등 330→600 | 600 | 20/17/18/45 | **기각**: 효과 없음 |
| 무작위 지터 1.2→6 | 1200 | 20/20/17/44 | **기각**: 좌석 편향 그대로 |
| 이·크다 능력 2회 (규칙 변경) | 600 | 18/22/18/41 | 효과 작음, 설계 결정 사항 |
| 호 나이트 보유자 이동 2→1 (규칙 변경) | 600 | 21/24/21/34 | 호 능력 사용 유지(0.95)하며 완화, 설계 결정 사항 |

### 권장 1단계 패키지 (규칙 변경 없음: 배치 대칭 + AI 가중치만)
배치 회전 대칭화 + 호 나이트 접근 25→15 + 이 교체 페널티 −4→−25 + 기묘 능력 페널티 −10→−20 + 크다 능력 보너스 +25.

n=2400, 같은 시드 before/after:
| | 기묘 | 크다 | 이 | 호 | 좌석 편차 | 차지/판 | 중앙값 턴 |
|---|---|---|---|---|---|---|---|
| 현재 | 20.8 | 20.2 | 17.9 | 41.0 | 20.7~28.5 | 7.09 | 124 |
| 1단계 | 22.7 | 22.2 | 21.4 | 33.7 | 23.3~26.5 | 8.70 | 124 |

- 승률 격차 23.1%p → 12.3%p, 좌석 격차 7.8%p → 3.2%p.
- 부작용/주의: AI 호 능력 사용이 0.96→0.38회로 줄고 평균 사용이 20.3바퀴로 늦어짐(AI 호가 덜 위협적이지만 능력 구경은 줄어듦), 기묘 첫 차지 91%로 초반 그림이 단조로워짐. **사람이 호를 잡았을 때의 강함은 이 패키지로 안 바뀜** — AI 가중치는 상대 AI만 약하게 만들 뿐임.
- 그래서 2단계는 설계 결정 필요(아래 플래그): 사람 기준 캐릭터 밸런스를 맞추려면 호 보유자 이동 제한 같은 규칙 파라미터를 Jang이 정해야 함.

### 설계 결정 플래그 (임의 변경 금지)
1. 호 나이트 보유자 이동 2→1: 시뮬에서 호 41→34%(n=600, 단독), 능력 사용 빈도 유지. "나이트로 차지한 왕은 무겁다"는 설명 가능. 대신 호 정체성 약화.
2. 이·크다 능력 2회: 효과 작음(+0~2%p). 기묘 2회와의 형평 명분은 있으나 수치 근거 약함.
3. 능력 armed 중 타이머 일시정지: 10초 규칙 변경이라 제외. 도크+힌트로 읽기 시간을 줄이는 쪽을 먼저 권장.
4. 호 능력에 확인 단계(2탭) 추가: 오조작 방지 vs 10초 압박. 현재 제안은 경고 문구+보라색 왕 칸까지만.
5. 새 한국어 힌트 문구는 i18n 카탈로그에 없어 en/ja/zh에서 한국어로 남음 — 카탈로그 항목 추가 필요.

---

## 정확한 패치 바늘 (overlay needle 교체)

아래 needle은 2026-12-13 받은 서빙 HTML에서 **각각 정확히 1회** 등장함을 확인함. 교체는 needle → replacement.

### A. 왕/보유자 CSS + 능력 도크 CSS
needle:
```
.cell.swap-hint:after{content:"⇄";position:absolute;color:#8c3295;font-size:22px;font-weight:950;z-index:5}
```
replacement (needle 유지 + 뒤에 추가):
```
.cell.swap-hint:after{content:"⇄";position:absolute;color:#8c3295;font-size:22px;font-weight:950;z-index:5}
.cell.piece-queen:after{content:'♕ Q'!important}
.cell.neutral-king{box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 6px #8d5b21,0 0 14px #ffd34d!important}
.crown-emblem{font-size:clamp(28px,7vw,45px);color:#6b3410}
.cell.crown-holder{box-shadow:inset 0 0 0 3px #fff,inset 0 0 0 6px var(--team),0 0 0 2px #ffd34d!important;background:radial-gradient(circle,#fffbe6 0 38%,#f3c94f 72%)!important;z-index:2}
.cell.crown-holder:before{content:"♛ 왕";left:50%;top:1px;transform:translateX(-50%);padding:1px 5px;border-radius:999px;background:#7a1f1f;color:#fff;font-size:10px;font-weight:950;line-height:1.35;white-space:nowrap;z-index:6;text-shadow:none}
.cell.crown-holder:after{content:""!important}
#crownStatus{display:flex;align-items:center;justify-content:center;min-height:44px;margin:6px 0;padding:6px 10px;border:3px solid #8d5b21;border-radius:12px;background:#fff3b8;color:#5b3410;font-size:16px;font-weight:950;text-align:center}
#crownStatus[data-owner="0"]{background:#dc5656;border-color:#7a1f1f;color:#fff}
#crownStatus[data-owner="1"]{background:#4279d7;border-color:#1d3f73;color:#fff}
#crownStatus[data-owner="2"]{background:#d2a71b;border-color:#7a5c05;color:#302500}
#crownStatus[data-owner="3"]{background:#3ba265;border-color:#175c36;color:#fff}
.cell.ability-target{box-shadow:inset 0 0 0 4px #7c3aed,inset 0 0 0 7px #ffe184!important}
.cell.ability-target:before{content:"✦";position:absolute;right:1px;top:0;z-index:6;color:#7c3aed;font-size:14px;font-weight:950;text-shadow:0 1px #fff}
@media(max-width:700px){
 .game{padding-bottom:calc(140px + env(safe-area-inset-bottom,0px))}
 #abilityBtn{position:fixed;z-index:46;left:50%;transform:translateX(-50%);bottom:calc(10px + env(safe-area-inset-bottom,0px));width:min(92vw,390px);min-height:56px;padding:10px 12px;font-size:17px;box-shadow:0 5px 18px #241b5b88}
 #abilityBtn:disabled{opacity:.8;background:#e8e2f2;color:#4a3f63}
 #skillHint{position:fixed;z-index:46;left:50%;transform:translateX(-50%);bottom:calc(76px + env(safe-area-inset-bottom,0px));width:min(92vw,390px);padding:7px 10px;border:2px solid #7c3aed;border-radius:12px;background:#fffdf5;color:#3b2a63;font-size:14px;font-weight:850;line-height:1.35;text-align:center;pointer-events:none;box-shadow:0 4px 14px #241b5b55}
}
```

### B. 왕 상태 배너 HTML + 렌더
needle:
```
<div class="goal-rank goal-opponent">♛ 30바퀴 끝에 왕을 가진 진영 승리</div>
```
replacement:
```
<div class="goal-rank goal-opponent">♛ 30바퀴 끝에 왕을 가진 진영 승리</div><div id="crownStatus" role="status" aria-live="polite">♛ 왕: 중앙 (주인 없음) · 폰으로 차지</div>
```
needle:
```
$('piecesLeft').textContent=`왕 ${game.crownOwner===null?'중앙':(game.crownOwner+1)+'P'} · 말 ${[0,1,2,3].map(team=>active(team).length).join(' : ')}`;
```
replacement (뒤에 배너 갱신 추가):
```
$('piecesLeft').textContent=`왕 ${game.crownOwner===null?'중앙':(game.crownOwner+1)+'P'} · 말 ${[0,1,2,3].map(team=>active(team).length).join(' : ')}`;const cs=$('crownStatus');if(cs){cs.dataset.owner=game.crownOwner===null?'':game.crownOwner;cs.textContent=game.crownOwner===null?'♛ 왕: 중앙 (주인 없음) · 폰으로 차지':`♛ 왕 보유: ${game.crownOwner+1}P ${CHAR[game.characters[game.crownOwner]]} · ${game.roundLimit-game.rounds}바퀴 남음`}
```

### C. 능력 대상 하이라이트
needle:
```
const options=new Map(targets().map(o=>[o.at,o.kind]));
```
replacement:
```
const options=new Map(targets().map(o=>[o.at,o.kind]));const selPiece=game.pieces.find(p=>p.id===game.selected);const abilityOnly=new Set();if(game.armed&&selPiece){const ch=game.characters[game.team];if(ch==='yi')targets().filter(o=>o.kind==='swap').forEach(o=>abilityOnly.add(o.at));else if(ch==='keuda')targets().filter(o=>o.kind==='attack').forEach(o=>abilityOnly.add(o.at));else if(ch==='ho')targets().filter(o=>o.kind==='attack'&&roleOf(at(o.at))==='king').forEach(o=>abilityOnly.add(o.at));else{const normal=new Set(legalOptions(selPiece,false).map(o=>o.at+o.kind));targets().filter(o=>!normal.has(o.at+o.kind)).forEach(o=>abilityOnly.add(o.at))}}
```
needle:
```
if(options.has(i))el.classList.add(options.get(i)==='attack'||options.get(i)==='demote'?'attack':options.get(i)==='swap'?'swap-hint':'hint');
```
replacement:
```
if(options.has(i))el.classList.add(options.get(i)==='attack'||options.get(i)==='demote'?'attack':options.get(i)==='swap'?'swap-hint':'hint');if(abilityOnly.has(i))el.classList.add('ability-target');
```

### D. 능력 버튼/힌트 문구 + 크다 종료 버튼 + 취소 피드백
needle (한 줄 전체):
```
$('abilityBtn').disabled=game.phase!=='playing'||skillSpent(game.team)||!selectedPiece||game.comboRemaining>0||game.mode==='ai'&&game.team!==0||currentChar==='gimyo'&&selectedPiece.role!=='special'&&selectedPiece.role!=='basic'||currentChar==='keuda'&&(selectedPiece.role!=='basic'||!legalOptions(selectedPiece).some(o=>o.kind==='attack'))||currentChar==='yi'&&!active(game.team).some(p=>p.role==='basic'&&p.id!==selectedPiece.id)||currentChar==='ho'&&(selectedPiece.role!=='special'||!active(game.team).some(p=>p.role==='queen'));$('abilityBtn').textContent=game.armed?'✕ 능력 취소':`✦ 능력 사용 · ${skillLeft(game.team)}회 남음`;$('abilityBtn').classList.toggle('armed',game.armed);$('skillHint').textContent=skillSpent(game.team)?'능력 사용 완료':game.armed?'빛나는 칸을 누르세요.':selectedPiece?'능력 버튼 → 빛나는 칸':'말을 선택하세요.';$('notice').textContent=game.notice;
```
replacement:
```
const comboEnd=game.comboRemaining>0;$('abilityBtn').disabled=!comboEnd&&(game.phase!=='playing'||skillSpent(game.team)||!selectedPiece||game.mode==='ai'&&game.team!==0||currentChar==='gimyo'&&selectedPiece.role!=='special'&&selectedPiece.role!=='basic'||currentChar==='keuda'&&(selectedPiece.role!=='basic'||!legalOptions(selectedPiece).some(o=>o.kind==='attack'))||currentChar==='yi'&&!active(game.team).some(p=>p.role==='basic'&&p.id!==selectedPiece.id)||currentChar==='ho'&&(selectedPiece.role!=='special'||!active(game.team).some(p=>p.role==='queen')));$('abilityBtn').textContent=comboEnd?'⚔ 연속 공격 종료':game.armed?(currentChar==='ho'?'✕ 취소 · 왕 공격 시 퀸 희생':'✕ 능력 취소'):`✦ 능력 사용 · ${skillLeft(game.team)}회 남음`;$('abilityBtn').classList.toggle('armed',game.armed||comboEnd);$('skillHint').textContent=comboEnd?'보라색 ✦ 적을 눌러 한 번 더 공격하거나, 아래 버튼으로 종료하세요.':skillSpent(game.team)?'능력을 모두 사용했습니다.':game.armed?({gimyo:'보라색 ✦ 칸 = 2배 이동·뛰어넘기 목적지',keuda:'보라색 ✦ 적을 누르면 연속 공격 시작',yi:'보라색 ⇄ 내 폰을 누르면 자리 교체',ho:'보라색 ✦ 왕을 누르면 퀸을 희생하고 차지'})[currentChar]:!selectedPiece?({gimyo:'① 내 폰·나이트 선택 → ② 능력 버튼',keuda:'① 공격 가능한 내 폰 선택 → ② 능력 버튼',yi:'① 내 말 선택 → ② 능력 버튼 → ③ 교체할 폰',ho:'① 내 나이트 선택 → ② 능력 버튼 (퀸 필요)'})[currentChar]:$('abilityBtn').disabled?({gimyo:'폰·나이트만 능력을 쓸 수 있습니다.',keuda:'지금 이 폰은 공격할 적이 없습니다.',yi:'교체할 다른 폰이 없습니다.',ho:'나이트를 선택하고 퀸이 살아 있어야 합니다.'})[currentChar]:'② 능력 버튼을 누르세요.';$('notice').textContent=game.notice;
```
needle:
```
function skill(){
 if(!game||game.phase!=='playing'||game.selected===null||skillSpent(game.team)||game.comboRemaining||game.mode==='ai'&&game.team!==0)return;
```
replacement:
```
function skill(){
 if(game&&game.comboRemaining){nextTurn(true,game.pendingExtra);return}
 if(!game||game.phase!=='playing'||game.selected===null||skillSpent(game.team)||game.comboRemaining||game.mode==='ai'&&game.team!==0)return;
```
needle:
```
game.selected=game.selected===piece.id?null:piece.id;game.armed=false;game.notice='빛나는 이동·공격 칸을 누르세요.';
```
replacement:
```
game.selected=game.selected===piece.id?null:piece.id;game.notice=game.armed?'능력을 취소했습니다. 빛나는 이동·공격 칸을 누르세요.':'빛나는 이동·공격 칸을 누르세요.';game.armed=false;
```

### E. 밸런스 1단계 (배치 대칭 + AI 가중치)
| needle | replacement | 의미 |
|---|---|---|
| `else if(team===1)front=pos(3+n,1);` | `else if(team===1)front=pos(2+n,1);` | 위 진영 폰 행 회전 대칭 |
| `else front=pos(9,3+n);` | `else front=pos(9,2+n);` | 오른쪽 진영 폰 행 회전 대칭 |
| `else if(team===1)rear=pos(4+n,0);` | `else if(team===1)rear=pos(3+n,0);` | 위 진영 후열 회전 대칭 |
| `else rear=pos(10,4+n);` | `else rear=pos(10,3+n);` | 오른쪽 진영 후열 회전 대칭 |
| `score+=(piece.role==='basic'\|\|game.characters[team]==='ho'&&piece.role==='special'?25:6)*(before-after);` | `score+=(piece.role==='basic'?25:game.characters[team]==='ho'&&piece.role==='special'?15:6)*(before-after);` | AI 호 나이트 돌진 완화 |
| `if(power&&game.characters[team]==='gimyo')score-=10;` | `if(power&&game.characters[team]==='gimyo')score-=20;if(power&&game.characters[team]==='keuda')score+=25;` | AI 기묘 소진 완화 + 크다 능력 가치 반영 |
| `score:aiScore(piece,option,true)-4` | `score:aiScore(piece,option,true)-25` | AI 이 교체 초반 남용 방지 |

주의: 배치 대칭화는 `spawnPawn`의 홈 칸 계산도 같은 `homeCells`를 쓰므로 자동 반영됨. 사람(0P)·왼쪽(2P) 배치는 그대로라 사람 화면 변화는 상대 배치뿐.

## 패치 후 검수 체크리스트 (부모 에이전트용, 미실행)
- 390px: 배너가 보드 위에서 보이는지, 보유 배지 `♛ 왕`가 칸 안에 들어가는지, 능력 도크가 보드 하단 행을 가리지 않는지(스크롤 여백 140px).
- 상태별: 중립 왕 / 폰 보유 / 호 나이트 보유 / 퀸 배지 ♕ / 3P 보유 시 진영색 테두리 구분.
- 능력별: 조건 안 맞는 말 선택 시 이유 문구, armed 시 보라색 ✦ 대상만 강조, 호 희생 경고, 크다 2번째 공격 종료 버튼, armed 중 다른 말 선택 시 취소 피드백.
- en/ja/zh에서 새 문구 한국어 잔류 여부(i18n 카탈로그 추가 결정).
