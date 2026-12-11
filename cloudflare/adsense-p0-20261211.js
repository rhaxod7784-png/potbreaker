/* POTBREAKER_ADSENSE_P0_20261211
 * AdSense P0 (low-value content) forward-only overlay for the live Worker.
 *
 * Why this file exists: the live site is served by the Cloudflare Worker
 * bundle in cloudflare/worker.js (content/v2 download, Worker #239,
 * app v1.0.93). There is no reproducible build from web/index.html:
 * scripts/build_worker.py is archived and generates an old v1.0.0 worker,
 * and web/index.html is a v1.0.0 snapshot, not the live source. So, like the
 * earlier mobile-ui / seo / ginkgo-tap patches, this change ships as a
 * small overlay that wraps worker_default.fetch. It never touches game
 * logic, rankings, or the D1 binding.
 *
 * What it does:
 *  - Serves 8 new Korean pages: /contact, /guide/pot-breaker-re,
 *    /guide/ginkgo, /guide/floor, /guide/strategy, /world, /faq, /updates.
 *    (Reviewable source text lives in docs/content/*.md.)
 *  - Loads the AdSense script (ca-pub-7687564326575687) unconditionally in
 *    <head> on informational pages: home (/ /en /zh /ja), /about and its
 *    locale variants, and the new pages. No ad slots are placed inside the
 *    game canvas or on gameplay screens; /privacy keeps the script off,
 *    as its own text states. The old env-var gating (ADSENSE_ENABLED /
 *    ADSENSE_PRIVACY_READY / ADSENSE_CONSENT_READY, /about only) is
 *    bypassed for these pages by this overlay.
 *  - Adds the new URLs to /sitemap.xml and /sitemap.txt.
 *  - Adds a 문의하기 (/contact) link after the first 개인정보 link in the
 *    site nav, a 심화 가이드 hub on /about, and a guide link strip on the
 *    home page (hidden while playing, like the existing guide section).
 *  - Rewrites the outdated AdSense sentence on the Korean /privacy page
 *    and bumps its 갱신일 to 2026-12-11. EN/JA/ZH privacy sentences still
 *    describe the old gating and need a follow-up patch.
 *  - Reports version 1.0.94 from /health (was 1.0.93).
 *
 * Deploy: see cloudflare/adsense-p0-DEPLOY.md. Never deploy the legacy
 * cloudflare/worker.js on its own; use scripts/restore_potbreaker_worker_v1_0_94.py
 * to build cloudflare/production-v1.0.94.js from the verified base + this file.
 */
(() => {
  const MARK = "pb-adsense-p0-20261211";
  const VERSION = "1.0.94";
  const PUBLISHER_ID = "ca-pub-7687564326575687";
  const ADS_SCRIPT = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + PUBLISHER_ID + '" crossorigin="anonymous"></scr' + 'ipt>';
  const ADS_META = '<meta name="google-adsense-account" content="' + PUBLISHER_ID + '">';
  const SITE = "https://potbreaker.com";

  const NAV = '<header class="pb-p0-head"><nav aria-label="사이트 안내"><a href="/">게임으로 돌아가기</a><a href="/about">게임 소개</a><a href="/guide/pot-breaker-re">폿 브레이커 공략</a><a href="/guide/ginkgo">깅코트리 공략</a><a href="/guide/floor">플로어 공략</a><a href="/world">세계관</a><a href="/faq">자주 묻는 질문</a><a href="/updates">업데이트</a><a href="/contact">문의하기</a></nav></header>';
  const FOOT = '<footer class="pb-p0-foot"><p>폿브레이커 (POT BREAKER) · CBZP · v' + VERSION + '</p><p><a href="/">게임으로 돌아가기</a> · <a href="/about">게임 소개</a> · <a href="/privacy">개인정보 및 광고 안내</a> · <a href="/contact">문의하기</a></p><p>문의: <a href="mailto:rhaxod7784@gmail.com">rhaxod7784@gmail.com</a></p></footer>';
  const CSS = '<style>body{margin:0;background:#eaf4ff;color:#29365c;font-family:system-ui,\'Malgun Gothic\',sans-serif;line-height:1.75}.pb-p0-head{background:#36538b;padding:10px 14px}.pb-p0-head nav{max-width:960px;margin:0 auto;display:flex;flex-wrap:wrap;gap:4px 16px}.pb-p0-head a{color:#fff;text-decoration:none;font-weight:700;font-size:14px}.pb-p0-main{max-width:960px;margin:0 auto;padding:28px 18px 40px;background:#fffdf8}.pb-p0-main h1{font-size:28px;line-height:1.3;margin:0 0 8px}.pb-p0-main h2{font-size:21px;margin:28px 0 8px}.pb-p0-main h3{font-size:17px;margin:20px 0 6px}.pb-p0-main p{margin:8px 0}.pb-p0-main table{border-collapse:collapse;margin:12px 0}.pb-p0-main th,.pb-p0-main td{border:1px solid #8da8cd;padding:6px 10px;text-align:left}.pb-p0-main a{color:#27518d}.pb-p0-foot{max-width:960px;margin:0 auto;padding:18px;font-size:14px;color:#56647c}.pb-p0-foot a{color:#27518d}</style>';

  function p0Page(path, title, description, body) {
    const jsonLd = '<script type="application/ld+json">' + JSON.stringify({ "@context": "https://schema.org", "@type": "WebPage", name: title, description: description, inLanguage: "ko", url: SITE + path }) + '</scr' + 'ipt>';
    return '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>' + title + ' | 폿브레이커</title><meta name="description" content="' + description + '"><link rel="canonical" href="' + SITE + path + '"><meta property="og:title" content="' + title + ' | 폿브레이커">' + '<meta property="og:description" content="' + description + '">' + '<meta property="og:type" content="website">' + ADS_META + ADS_SCRIPT + CSS + jsonLd + '</head><body>' + NAV + '<main class="pb-p0-main">' + body + '</main>' + FOOT + '</body></html>';
  }

  const P0_PAGES = {
    "/contact": {
      title: "문의하기", desc: "폿브레이커 운영자에게 이메일로 문의하는 방법, 문의할 때 함께 적으면 좋은 내용, 답변과 개인정보 처리 안내.",
      body: '<h1>문의하기</h1><p>폿브레이커(POT BREAKER) 운영자에게 연락하는 페이지입니다. 게임 오류, 랭킹 문의, 광고·개인정보 관련 요청, 콘텐츠 제보 등 어떤 문의든 이메일로 받습니다. 전화 상담은 운영하지 않으며, 모든 문의는 이메일로만 답변합니다.</p><h2>연락처</h2><p>이메일: <a href="mailto:rhaxod7784@gmail.com">rhaxod7784@gmail.com</a> · 서비스명: 폿브레이커 (POT BREAKER) · 운영: CBZP</p><p>이메일 제목에는 문의 종류를 적어 주시면 더 빨리 확인할 수 있습니다. 예를 들어 게임 오류는 [폿브레이커 오류], 랭킹 문의는 [폿브레이커 랭킹], 개인정보 관련 요청은 [폿브레이커 개인정보]처럼 적어 주세요.</p><h2>문의할 때 함께 적어 주시면 좋은 내용</h2><p>게임 오류를 신고할 때는 플레이한 게임(폿 브레이커 RE, 깅코트리 브레이커, 플로어 브레이커 중 하나), 사용한 기기(스마트폰 기종이나 PC 브라우저), 발생한 화면과 그 전에 한 행동을 적어 주세요. 스크린샷이 있으면 함께 보내 주세요. 랭킹 문의는 등록한 닉네임과 난이도, 경기 날짜와 시간을 적어 주세요. 개인정보 열람·정정·삭제 요청은 어떤 기록인지 구체적으로 적어 주세요.</p><h2>메일로 바로 보내기</h2><form action="mailto:rhaxod7784@gmail.com" method="post" enctype="text/plain"><p><label>제목<br><input type="text" name="subject" size="48" value="[폿브레이커 문의] "></label></p><p><label>문의 내용<br><textarea name="body" rows="8" cols="56" placeholder="플레이한 게임, 사용한 기기, 발생한 상황을 적어 주세요."></textarea></label></p><p><button type="submit">메일 앱으로 보내기</button></p></form><p>위 버튼을 누르면 메일 앱이 열리고, 작성한 내용이 새 메일로 옮겨집니다. 메일 앱이 열리지 않으면 rhaxod7784@gmail.com으로 직접 메일을 보내 주세요.</p><h2>답변과 개인정보 처리</h2><p>받은 문의는 확인한 뒤 이메일로 답변합니다. 문의 내용과 이메일 주소는 답변과 요청 처리 목적으로만 사용하며, 다른 목적으로 사용하거나 제3자에게 제공하지 않습니다. 개인정보 처리의 자세한 내용은 <a href="/privacy">개인정보 및 광고 안내</a> 페이지에서 확인할 수 있습니다.</p><h2>먼저 확인하면 좋은 페이지</h2><p>게임 조작이나 규칙이 궁금하면 <a href="/about">게임 소개</a>와 심화 공략 페이지를 먼저 확인해 주세요. <a href="/faq">자주 묻는 질문</a>에는 로딩, 모바일 화면, 랭킹, 광고에 대한 답변이 정리되어 있습니다. <a href="/updates">업데이트 노트</a>에서는 최근 변경 내용과 앞으로의 계획을 확인할 수 있습니다.</p>'
    },
    "/guide/pot-breaker-re": {
      title: "폿 브레이커 RE 심화 공략", desc: "사무실 미로 19×11, 크다 부장 150도 시야, 벽 넘기와 화분 관리, 난이도별 차이까지 정리한 폿 브레이커 RE 심화 공략.",
      body: '<h1>폿 브레이커 RE 심화 공략</h1><p>폿 브레이커 RE는 CBZP 사무실 미로에서 인턴 고양이 기묘가 크다 부장의 추격을 피하며 화분을 던지는 게임입니다. 목표는 단 하나, 크다 부장에게 화분을 먼저 맞히는 것입니다. 이 페이지는 기본 조작을 아는 분을 위한 심화 공략입니다. <a href="/about">게임 소개</a> 페이지의 기본 가이드와 함께 읽으면 좋습니다.</p><h2>판과 승패</h2><p>사무실 미로는 가로 19칸, 세로 11칸입니다. 기묘와 크다 부장은 미로 안에서 움직이고, 파티션은 이동을 막는 벽이 됩니다. 화분을 던져 상대에게 맞히면 승리하고, 크다 부장의 화분에 맞으면 패배합니다. 바닥에는 화분이 항상 3개 유지되며, 화분을 주우면 다시 채워집니다. 기묘가 한 번에 들고 있을 수 있는 화분은 1개, 크다 부장은 2개입니다.</p><h2>크다 부장의 시야를 읽는 법</h2><p>크다 부장은 좌우 150도 범위를 봅니다. 정확히는 정면을 기준으로 5도에서 155도 사이, 거리 3.4칸 안에 기묘가 들어오면 들킨 것입니다. 중요한 점은 파티션이 시야를 가리지 않는다는 것입니다. 벽 뒤에 숨어도 시야 안에 있으면 들킵니다. 그래서 도망칠 때는 벽 뒤가 아니라 시야 밖, 즉 크다 부장의 뒤쪽이나 먼 거리로 움직여야 합니다. 크다 부장에게 들키면 약 2.8초 동안 마지막으로 본 위치를 기억하고 그곳으로 쫓아옵니다.</p><h2>벽 넘기와 대시</h2><p>기묘는 벽 넘기를 사용해 벽을 뛰어넘을 수 있습니다. 벽 넘기 스택은 5초에 1씩 차고 최대 3까지 쌓입니다. 위급할 때만 쓰고, 평소에는 1개 이상 남겨 두는 것이 좋습니다. 크다 부장도 화분을 들고 있을 때는 벽을 최대 3개까지 뚫고 지나올 수 있으며, 이 돌파는 15초에 한 번만 쓸 수 있습니다. 크다 부장이 벽을 뚫고 나온 직후 15초는 벽 뒤가 비교적 안전합니다. 이 시간을 이용해 화분을 줍고 위치를 다시 잡으세요.</p><h2>화분 관리</h2><p>화분은 이 게임의 탄약이자 생명줄입니다. 기묘는 화분을 1개만 들 수 있으므로, 던지기 전에 반드시 명중할 각도를 확인하세요. 화분은 던진 방향으로 직선으로 날아가고, 크다 부장의 화분과 공중에서 만나면 작은 화분이 사라집니다. 크다 부장의 화분 사거리는 기묘보다 깁니다. 멀리서 던지기보다 파티션 모서리에서 짧게 던지는 편이 안전합니다. 바닥 화분은 항상 3개가 유지되므로, 화분이 떨어진 위치를 기억해 두면 다음 공격 준비가 빨라집니다.</p><h2>방울 소리와 거리</h2><p>기묘가 크다 부장에게 5칸 이내로 다가가면 방울 소리가 납니다. 방울은 방향을 알려주지 않지만, 크다 부장이 가깝다는 신호입니다. 방울이 울리면 즉시 시야를 확인하고, 뒤로 물러나거나 벽 넘기로 거리를 벌리세요. 반대로 크다 부장의 화분은 2.8초에 한 번씩 날아오므로, 화분을 던진 직후에는 크다 부장의 반격을 피할 준비를 해야 합니다.</p><h2>난이도별 차이</h2><p>난이도는 노멀, 하드, 베리하드로 나뉩니다. 난이도가 올라갈수록 크다 부장이 더 오래 버티고 더 적극적으로 쫓아옵니다. 아래 표는 이슈 #1에서 검증 중인 확정안이며, 라이브 엔진과 대조하는 중입니다. 표의 수치가 실제 게임과 다르게 느껴지면 <a href="/contact">문의 페이지</a>로 알려 주세요.</p><table><tr><th>난이도</th><th>크다 부장 HP(검증 중)</th></tr><tr><td>노멀</td><td>5</td></tr><tr><td>하드</td><td>7</td></tr><tr><td>베리하드</td><td>10</td></tr></table><h2>초보자가 자주 하는 실수</h2><p>첫째, 벽 뒤에 숨으면 안전한 줄 알고 가만히 있는 것입니다. 파티션은 시야를 가리지 않으므로, 숨어 있는 동안 크다 부장이 다가옵니다. 둘째, 화분을 아끼지 않고 멀리서 던지는 것입니다. 사거리가 짧은 기묘의 화분은 멀리서 던지면 벽에 막히기 쉽습니다. 셋째, 벽 넘기 스택을 모두 써버리는 것입니다. 도망갈 수단을 남겨 두지 않으면 코너에 몰렸을 때 빠져나올 방법이 없습니다. 마지막으로, 크다 부장이 벽을 뚫는 소리를 듣고도 같은 자리에 머무는 것입니다. 돌파 직후에는 바로 자리를 옮기세요.</p><p>다른 게임 공략도 확인해 보세요: <a href="/guide/ginkgo">깅코트리 브레이커 심화 공략</a> · <a href="/guide/floor">플로어 브레이커 심화 공략</a> · <a href="/guide/strategy">세 게임 공통 전략</a></p>'
    },
    "/guide/ginkgo": {
      title: "깅코트리 브레이커 심화 공략", desc: "60초 동안 노란 은행 열매를 골라 누르는 게임. 연속 성공 지키는 법, 난이도별 상태 변화 주기, 랭킹 등록 방법을 정리했습니다.",
      body: '<h1>깅코트리 브레이커 심화 공략</h1><p>깅코트리 브레이커는 60초 동안 은행나무에서 노란 열매를 골라 누르는 점수 게임입니다. 시작 화면에서 난이도를 고르고 은행나무로 출근 버튼을 누르면 경기가 시작됩니다. 단순해 보이지만, 연속 성공과 나무의 상태 변화를 읽는 것이 점수를 가릅니다.</p><h2>무엇을 눌러야 하나</h2><p>노란 열매를 누르면 점수와 연속 성공 횟수가 올라갑니다. 잎을 누르면 연속 성공이 끊기고, 썩은 열매를 누르면 0.5초 동안 입력이 막힙니다. 나무의 상태는 주기적으로 바뀝니다. 노멀에서는 3초, 하드에서는 2초, 베리하드에서는 1초마다 상태가 변합니다. 난이도가 올라갈수록 노란 열매를 찾고 누르는 속도가 중요해집니다.</p><h2>연속 성공을 지키는 법</h2><p>점수의 핵심은 연속 성공입니다. 노란 열매만 정확히 누르면 연속 성공이 쌓이고 점수가 빠르게 오릅니다. 잎을 한 번 잘못 눌러도 경기가 끝나지는 않지만, 쌓은 연속 성공이 끊기므로 점수 상승이 멈춥니다. 확실하지 않으면 누르지 않는 것이 좋습니다. 썩은 열매는 더 위험합니다. 0.5초 동안 입력이 막히면 그 시간에 노란 열매를 놓치게 됩니다. 색이 애매하면 기다렸다가 다음 상태 변화를 보고 누르세요.</p><h2>화면을 보는 순서</h2><p>나무 전체를 한 번에 보려고 하면 놓치는 열매가 많아집니다. 화면을 왼쪽에서 오른쪽으로, 위에서 아래로 훑으며 노란 열매만 찾는 습관을 들이세요. 상태가 바뀌는 순간에는 잠깐 멈추고 새 배치를 확인한 뒤 다시 누르기 시작합니다. 베리하드에서는 상태가 1초마다 바뀌므로, 한 번에 하나씩 정확히 누르는 것이 여러 개를 성급하게 누르는 것보다 낫습니다.</p><h2>난이도 고르는 법</h2><p>처음에는 노멀로 나무의 상태 변화 주기에 익숙해지세요. 노란 열매를 놓치지 않고 60초를 보낼 수 있게 되면 하드로 올립니다. 하드에서는 2초마다 상태가 바뀌므로, 화면을 훑는 속도를 높여야 합니다. 베리하드는 1초마다 바뀌어 거의 반사 신경 게임이 됩니다. 점수보다 연속 성공 유지에 집중하면 베리하드에서도 안정적인 점수가 나옵니다.</p><h2>랭킹 등록</h2><p>경기가 끝나면 닉네임을 입력해 랭킹에 등록할 수 있습니다. 닉네임은 최대 16자까지 입력할 수 있습니다. 부적절한 닉네임은 등록이 거부될 수 있습니다. 랭킹은 난이도별로 나뉘며, 점수와 최고 연속 성공 횟수가 함께 저장됩니다. 랭킹에 등록하지 않아도 경기 기록은 사라지지 않지만, 다른 플레이어와 점수를 비교하려면 등록이 필요합니다.</p><h2>서버 판정과 주의점</h2><p>깅코트리 브레이커의 탭 판정은 화면에 보이는 상태와 서버 시간을 함께 확인합니다. 네트워크가 느리면 화면에 보이는 것과 판정이 어긋날 수 있으며, 이 경우 서버 시간을 기준으로 0.85초의 여유를 두고 판정합니다. 점수가 화면과 다르게 느껴지면 네트워크 상태를 확인하고 다시 시도해 주세요. 경기 중 화면을 벗어나거나 새로고침을 하면 진행 중인 기록이 사라질 수 있습니다.</p><p>다른 게임 공략도 확인해 보세요: <a href="/guide/pot-breaker-re">폿 브레이커 RE 심화 공략</a> · <a href="/guide/floor">플로어 브레이커 심화 공략</a> · <a href="/guide/strategy">세 게임 공통 전략</a></p>'
    },
    "/guide/floor": {
      title: "플로어 브레이커 심화 공략", desc: "11×11 판에서 네 진영이 중앙의 왕을 차지하는 난투 체스. 캐릭터 능력, 감 과장의 가호, 차례 운영의 기본을 정리했습니다.",
      body: '<h1>플로어 브레이커 심화 공략</h1><p>플로어 브레이커는 11×11 게임판에서 네 진영이 중앙의 왕을 차지하고 지키는 난투 체스입니다. 크다 부장과 감 과장이 체스를 두던 판을 기묘가 엎어버리면서 시작된 소동이 이 게임의 출발점입니다. AI 세 진영과 대전하거나, 같은 기기에서 네 명이 차례로 플레이할 수 있습니다.</p><h2>게임의 목표</h2><p>목표는 중앙에 있는 왕을 차지하고 지키는 것입니다. 내 말을 골라 이동 가능한 칸과 공격 가능한 칸을 확인한 뒤, 한 차례에 말 하나를 움직입니다. 한 차례의 행동 제한 시간은 10초입니다. 시간 안에 움직이지 않으면 차례가 넘어가므로, 미리 다음 수를 생각해 두는 것이 좋습니다. 선공 진영은 무작위로 정해집니다.</p><h2>네 진영과 캐릭터</h2><p>네 진영은 기묘, 크다 부장, 이 대리, 호 사원입니다. 각 진영은 다른 캐릭터가 이끌며, 캐릭터마다 이동 방식과 능력이 다릅니다. 기묘는 폰 또는 나이트의 이동 거리를 두 배로 늘리고 적을 뛰어넘을 수 있으며, 이 능력은 한 게임에 두 번까지 쓸 수 있습니다. 다른 캐릭터의 능력은 게임 화면의 캐릭터 설명에서 확인할 수 있습니다. 내 캐릭터를 고를 때는 이동 거리보다 내 플레이 방식에 맞는 능력을 고르는 것이 좋습니다.</p><h2>감 과장의 가호</h2><p>감 과장은 판 위에 직접 나서지 않고 하늘에서 가호를 내립니다. 가호는 숨은 축복 아이템 6개로, 판 중앙 7×7 영역(가로·세로 2~8칸, 중앙 칸 제외)에 숨겨져 있습니다. 축복의 효과는 두 가지뿐입니다. extra(추가 턴 1회) 4개와 pawn(폰 1개 생성) 2개입니다. 왕을 차지한 진영은 축복을 받을 수 없어, 그 축복은 자리에 남습니다. 축복은 한 번 받으면 사라지므로, 상대보다 먼저 차지하는 것이 중요합니다. 어떤 축복인지 미리 알 수 없으니, 특정 축복에 전략을 걸기보다 왕을 지키는 것을 우선하세요. 축복의 종류와 개수는 <a href=\"/guide/strategy\">세 게임 공통 전략</a> 페이지에도 정리되어 있습니다.</p><h2>차례 운영의 기본</h2><p>첫째, 왕에서 너무 멀리 떨어지지 마세요. 왕을 차지한 뒤에는 지키는 것이 공격보다 중요합니다. 둘째, 10초 제한을 의식하세요. 차례가 돌아오기 전에 다음에 움직일 말과 갈 칸을 정해 두면 시간을 아낄 수 있습니다. 셋째, 세 진영이 서로 견제한다는 점을 이용하세요. 한 진영만 집중 공격하면 다른 진영이 왕을 차지할 수 있습니다. 넷째, 기묘의 뛰어넘기 능력은 위기 탈출용으로 아껴 두세요. 한 게임에 두 번뿐이므로, 왕을 빼앗길 위기나 결정적인 공격 기회에 쓰는 것이 좋습니다.</p><h2>AI 대전과 4인 대전</h2><p>AI 대전은 나와 AI 세 진영이 대결합니다. AI는 각자 다른 진영을 맡아 왕을 노리므로, AI끼리 싸우는 틈을 노리는 것도 전략입니다. 같은 기기 4인 대전은 네 명이 차례로 한 기기에서 플레이합니다. 화면을 넘겨줄 때는 내 차례가 끝났는지 확인하고, 상대의 말을 보지 않도록 주의해 주세요. 플로어 브레이커의 대국 상태는 현재 브라우저 화면에서만 유지되며, 랭킹 등록이나 로그인은 제공하지 않습니다.</p><p>다른 게임 공략도 확인해 보세요: <a href="/guide/pot-breaker-re">폿 브레이커 RE 심화 공략</a> · <a href="/guide/ginkgo">깅코트리 브레이커 심화 공략</a> · <a href="/guide/strategy">세 게임 공통 전략</a></p>'
    },
    "/guide/strategy": {
      title: "세 게임 공통 전략과 감 과장의 가호", desc: "폿 브레이커 RE, 깅코트리 브레이커, 플로어 브레이커에 공통으로 통하는 전략과 플로어 브레이커 감 과장의 가호를 정리했습니다.",
      body: '<h1>세 게임 공통 전략과 감 과장의 가호</h1><p>폿브레이커에는 세 가지 게임이 있습니다. 폿 브레이커 RE는 사무실 미로 추격전, 깅코트리 브레이커는 60초 터치 점수 게임, 플로어 브레이커는 11×11 난투 체스입니다. 장르는 다르지만, 세 게임에 공통으로 통하는 전략이 있습니다. 이 페이지에서는 공통 원칙과 플로어 브레이커의 감 과장 가호를 정리합니다.</p><h2>공통 원칙 1: 도망갈 길을 먼저 본다</h2><p>세 게임 모두 공격보다 생존이 먼저입니다. 폿 브레이커 RE에서는 화분을 던지기 전에 탈출로를 확인하고, 플로어 브레이커에서는 말을 움직이기 전에 왕을 지킬 다음 수를 생각하고, 깅코트리 브레이커에서는 확실하지 않은 열매를 누르지 않는 것이 좋습니다. 공격 기회는 다시 오지만, 한 번의 실수는 경기 전체를 흔듭니다.</p><h2>공통 원칙 2: 자원을 아껴 쓴다</h2><p>폿 브레이커 RE의 화분과 벽 넘기, 플로어 브레이커의 기묘 뛰어넘기, 깅코트리 브레이커의 연속 성공은 모두 아껴 써야 하는 자원입니다. 화분은 한 번에 1개만 들 수 있고, 벽 넘기는 5초에 1씩 차며, 기묘의 뛰어넘기는 한 게임에 두 번뿐입니다. 위기 상황이 아닐 때는 자원을 쓰고 싶어지는 유혹을 참으세요. 자원이 있을 때와 없을 때의 선택지는 완전히 다릅니다.</p><h2>공통 원칙 3: 상대의 다음 행동을 읽는다</h2><p>크다 부장은 들킨 위치를 기억하고 2.8초 동안 쫓아오며, 벽을 뚫는 돌파는 15초에 한 번만 씁니다. 플로어 브레이커의 AI 진영도 왕을 노리는 방향이 보입니다. 깅코트리 브레이커의 나무는 난이도마다 정해진 주기로 상태가 바뀝니다. 상대의 행동에는 주기와 패턴이 있으므로, 한 번 당하고 나면 다음에는 같은 실수를 반복하지 않도록 메모하듯 기억해 두세요.</p><h2>감 과장의 가호 — 플로어 브레이커 숨은 축복</h2><p>플로어 브레이커에서 감 과장의 가호는 숨은 축복 아이템 6개로 판에 등장합니다. 축복은 판 중앙 7×7 영역(가로·세로 2~8칸, 중앙 칸 제외)에 숨겨져 있으며, 효과는 두 가지뿐입니다.</p><table><tr><th>축복</th><th>효과</th><th>개수</th></tr><tr><td>extra</td><td>차례를 한 번 더 진행합니다(추가 턴 1회)</td><td>4개</td></tr><tr><td>pawn</td><td>폰 1개를 새로 생성합니다</td><td>2개</td></tr></table><p>왕을 차지한 진영은 축복을 받을 수 없어, 축복은 그 자리에 남습니다. 하트는 없습니다. 이전 초안에서 이 축복을 하트 +1/−1, 화분 풀충전, 필드 화분 리셋 4종 각 25%로 설명한 것은 잘못된 내용이라 2026-12-11에 바로잡았습니다. 축복은 6개뿐이고 어떤 축복이 나올지 미리 알 수 없으므로, 특정 축복에 의존하는 전략은 세우지 않는 것이 좋습니다. 아이템을 노리는 것보다 왕을 지키는 것을 우선하세요. 아이템은 얻으면 좋은 보너스 정도로 생각하는 것이 안전합니다.</p><h2>난이도 고르는 법</h2><p>세 게임 모두 난이도를 고를 수 있습니다. 처음에는 노멀로 규칙과 속도에 익숙해지고, 안정적으로 플레이할 수 있게 되면 하드로 올리세요. 베리하드는 규칙을 이미 아는 분을 위한 난이도입니다. 난이도를 올릴 때는 점수보다 실수를 줄이는 것을 목표로 삼으세요. 실수가 줄면 점수는 자연히 따라옵니다.</p><h2>랭킹에 도전하는 마음가짐</h2><p>폿 브레이커 RE와 깅코트리 브레이커는 경기가 끝나면 닉네임을 입력해 랭킹에 등록할 수 있습니다. 랭킹은 난이도별로 나뉩니다. 첫 도전부터 높은 순위를 노리기보다, 내 최고 기록을 조금씩 갱신하는 것을 목표로 삼으세요. 랭킹에 등록할 때는 부적절한 닉네임은 거부될 수 있으니, 다른 사람에게 보여도 부끄럽지 않은 닉네임을 사용해 주세요.</p><p>게임별 공략: <a href="/guide/pot-breaker-re">폿 브레이커 RE</a> · <a href="/guide/ginkgo">깅코트리 브레이커</a> · <a href="/guide/floor">플로어 브레이커</a></p>'
    },
    "/world": {
      title: "CBZP 세계관과 캐릭터", desc: "클라우드 베어 동물원 CBZP 사무실의 이야기. 인턴 고양이 기묘, 악어 크다 부장, 까마귀 감 과장, 이 대리, 호 사원을 소개합니다.",
      body: '<h1>CBZP 세계관과 캐릭터</h1><p>폿브레이커의 무대는 CBZP, 클라우드 베어 동물원(CLOUD BEAR ZOO PARK)입니다. 겉으로는 평범한 사무실이지만, 출근 첫날부터 수상한 일이 벌어지는 곳입니다. 이 페이지에서는 CBZP의 세계관과 등장 캐릭터를 소개합니다. 게임의 규칙보다 이야기를 먼저 알고 싶다면 여기서 시작하세요.</p><h2>CBZP는 어떤 곳인가</h2><p>CBZP는 동물들이 일하는 사무실입니다. 인턴으로 입사한 고양이 기묘의 첫 출근날, 사무실에서는 이미 화분이 날아다니고 있었습니다. CBZP의 하루는 회의와 서류가 아니라 추격전과 체스판 뒤집기로 흘러갑니다. 게임 세 개는 모두 CBZP 사무실의 하루에서 나온 이야기입니다. 폿 브레이커 RE는 사무실 미로에서의 추격전, 깅코트리 브레이커는 은행나무로 출근하는 길, 플로어 브레이커는 체스판을 둘러싼 소동입니다.</p><h2>기묘: 인턴 고양이</h2><p>기묘는 CBZP에 입사한 첫날부터 살아남기 프로젝트를 시작하게 된 인턴 고양이입니다. 수상한 사무실에서 날아오는 화분을 피하고, 크다 부장의 시야를 피해 움직이며, 때로는 화분을 던져 맞서 싸웁니다. 기묘의 무기는 빠른 판단과 벽 넘기입니다. 겁이 없는 것은 아니지만, 도망치는 와중에도 다음 수를 생각하는 침착함이 있습니다. 플로어 브레이커에서는 폰과 나이트의 이동 거리를 두 배로 늘리고 적을 뛰어넘는 능력을 씁니다.</p><h2>크다 부장: 악어 부장</h2><p>크다 부장은 CBZP 사무실을 지키는 악어 부장입니다. 덩치가 크고 시야가 넓어, 사무실 미로에서는 가장 위협적인 존재입니다. 좌우 150도를 보며 기묘를 찾고, 화분을 들고 있을 때는 파티션을 뚫고 쫓아옵니다. 하지만 크다 부장도 마냥 무서운 존재만은 아닙니다. 체스를 둘 때는 조용히 판 앞에 앉아 있는 모습도 보이고, 플로어 브레이커에서는 기묘의 장난에 판을 엎어버리는 소동에 휘말리기도 합니다.</p><h2>감 과장: 까마귀 과장</h2><p>감 과장은 까마귀 과장으로, 사무실에서 가장 조용하지만 가장 넓게 보는 존재입니다. 폿 브레이커 RE의 오프닝에서는 이상한 사무실을 지켜보는 모습으로 등장합니다. 플로어 브레이커에서는 판 위에 직접 나서지 않고 하늘에서 가호를 내립니다. 감 과장의 가호는 아이템 형태로 나타나며, 받을 때까지 어떤 효과인지 알 수 없습니다. 감 과장은 CBZP의 감사원 같은 존재로, 대전의 기묘한 여행 이야기의 감 과장과 같은 캐릭터입니다.</p><h2>이 대리와 호 사원</h2><p>이 대리는 이글스 출신으로, 플로어 브레이커에서 한 진영을 이끕니다. 호 사원은 또 다른 진영을 맡아 네 진영의 대결을 완성합니다. 네 캐릭터가 각자 다른 진영을 이끌기 때문에, 플로어 브레이커에서는 같은 판에서도 매번 다른 대결이 펼쳐집니다. 각 캐릭터의 능력과 이동 방식은 게임 화면의 캐릭터 설명에서 확인할 수 있습니다.</p><h2>세 게임의 이야기 연결</h2><p>세 게임은 따로 노는 이야기가 아니라 CBZP의 하루로 연결됩니다. 아침에 은행나무로 출근하는 길에 깅코트리 브레이커가 있고, 사무실에 들어서면 폿 브레이커 RE의 추격전이 시작되며, 점심시간 체스판 앞에서는 플로어 브레이커의 소동이 벌어집니다. 게임을 플레이할 때 캐릭터의 대사와 오프닝 컷을 함께 보면 CBZP의 하루가 조금 더 또렷하게 보일 것입니다. 세계관은 계속 추가될 예정이며, 새로운 캐릭터와 이야기는 <a href="/updates">업데이트 노트</a>에서 먼저 소개합니다.</p>'
    },
    "/faq": {
      title: "자주 묻는 질문", desc: "폿브레이커 요금, 설치, 로딩, 스마트폰 플레이, 랭킹, 닉네임, 광고, 개인정보, 문의, 버전에 대한 답변.",
      body: '<h1>자주 묻는 질문</h1><p>폿브레이커에 대해 자주 받는 질문을 모았습니다. 찾는 답이 없으면 <a href="/contact">문의 페이지</a>에서 이메일로 문의해 주세요.</p><h2>폿브레이커는 어떤 게임인가요?</h2><p>폿브레이커는 CBZP 사무실을 무대로 한 브라우저 게임 모음입니다. 폿 브레이커 RE는 사무실 미로에서 기묘가 크다 부장을 피해 화분을 던지는 추격전, 깅코트리 브레이커는 60초 동안 은행 열매를 골라 누르는 점수 게임, 플로어 브레이커는 11×11 판에서 네 진영이 중앙의 왕을 차지하는 난투 체스입니다. 세 게임 모두 브라우저에서 바로 플레이할 수 있으며, 계정 가입이 필요하지 않습니다.</p><h2>무료인가요? 설치가 필요한가요?</h2><p>무료이며 설치가 필요하지 않습니다. 브라우저에서 potbreaker.com에 접속하면 바로 플레이할 수 있습니다. 예전에는 Android 앱으로도 제공한 적이 있으나, 현재 정규 버전은 웹 게임입니다. Android v0.16.0은 레거시 버전으로 보존하고 있습니다.</p><h2>게임이 바로 시작되지 않아요</h2><p>폿 브레이커 RE는 첫 실행 때 Python 게임 엔진을 불러옵니다. 인터넷 연결이 필요하며, 첫 로딩에는 시간이 걸릴 수 있습니다. 로딩 화면이 멈춘 것처럼 보이면 잠시 기다렸다가 새로고침한 뒤 다시 시도해 주세요. 연결이 불안정한 환경에서는 로딩이 실패할 수 있습니다. 그래도 시작되지 않으면 사용한 브라우저와 기기, 화면에 나온 오류 메시지를 함께 문의 페이지로 알려 주세요.</p><h2>스마트폰에서는 어떻게 플레이하나요?</h2><p>스마트폰에서는 가로 화면으로 플레이하는 것을 권장합니다. 세로 화면에서는 게임 시작 안내가 나오거나 화면이 잘릴 수 있습니다. 터치로 이동 방향을 누르고 공격·대시 버튼을 사용합니다. PC에서는 방향키 또는 WASD로 이동하고 Space로 화분을 던지며 Shift로 벽을 넘습니다.</p><h2>랭킹은 어떻게 등록하나요?</h2><p>폿 브레이커 RE와 깅코트리 브레이커는 경기가 끝나면 닉네임을 입력해 랭킹에 등록할 수 있습니다. 닉네임은 최대 16자까지 입력할 수 있으며, 승리한 경기만 등록할 수 있습니다. 부적절한 닉네임은 등록이 거부될 수 있습니다. 랭킹은 난이도별로 나뉩니다. 플로어 브레이커는 랭킹 등록을 제공하지 않습니다.</p><h2>닉네임이 거부되는 이유는 무엇인가요?</h2><p>욕설이나 부적절한 표현이 들어간 닉네임은 자동으로 거부됩니다. 닉네임은 다른 플레이어에게도 보이므로, 누구에게 보여도 괜찮은 이름을 사용해 주세요. 거부 사유가 잘못되었다고 생각되면 문의 페이지로 닉네임과 함께 알려 주세요.</p><h2>광고가 보이지 않는데 왜 그런가요?</h2><p>광고는 게임 소개·가이드·문의 페이지에서 로드됩니다. 게임 플레이 화면과 개인정보 안내 페이지에서는 광고 스크립트를 로드하지 않습니다. 광고 차단 프로그램을 사용하고 있으면 광고가 보이지 않을 수 있습니다. 광고와 쿠키에 대한 자세한 내용은 <a href="/privacy">개인정보 및 광고 안내</a> 페이지에서 확인할 수 있습니다.</p><h2>개인정보는 어떻게 처리되나요?</h2><p>계정 가입이나 실명·이메일·전화번호 입력은 필요하지 않습니다. 게임 기록으로는 무작위 방문자 식별자, 게임 식별자, 선택 난이도, 진행 상태와 경기 시간, 게임 이벤트가 저장될 수 있습니다. 랭킹 등록을 선택하면 닉네임과 난이도, 경기 시간 또는 점수가 저장됩니다. 자세한 내용은 <a href="/privacy">개인정보 및 광고 안내</a> 페이지를 확인해 주세요.</p><h2>문의는 어디로 하나요?</h2><p><a href="/contact">문의 페이지</a>에서 이메일 rhaxod7784@gmail.com으로 연락할 수 있습니다. 게임 오류, 랭킹 문의, 개인정보 요청 등 어떤 문의든 이메일로 받습니다. 문의할 때는 플레이한 게임과 사용한 기기, 발생한 상황을 함께 적어 주시면 더 빨리 확인할 수 있습니다.</p><h2>버전은 어떻게 확인하나요?</h2><p>현재 라이브 버전은 v1.0.94이며, /health 페이지에서 확인할 수 있습니다. 버전별 변경 내용은 <a href="/updates">업데이트 노트</a> 페이지에서 확인할 수 있습니다. 웹 게임의 오래된 스냅샷에 적힌 v1.0.0 표기는 라이브 버전과 다를 수 있으며, 라이브 기준은 Cloudflare Worker에 배포된 버전입니다.</p>'
    },
    "/updates": {
      title: "업데이트 노트와 개발 일지", desc: "폿브레이커 변경 기록과 앞으로의 계획. v1.0.94 애드센스 P0, v1.0.93, 운영 기준본 동기화, 모바일 UI 개선까지.",
      body: '<h1>업데이트 노트와 개발 일지</h1><p>폿브레이커의 변경 기록과 앞으로의 계획을 정리합니다. 라이브 버전은 /health 페이지에서 확인할 수 있습니다. 아래 날짜는 한국 시간 기준이며, 변경 내용은 배포 기록과 커밋을 기준으로 정리했습니다.</p><h2>v1.0.94 — 2026-12-11 (이 브랜치, 아직 배포 전)</h2><p>애드센스 심사에서 받은 거절 사유는 가치 없는 콘텐츠였습니다. 게임만 있고 읽을 콘텐츠가 부족하다는 지적에 따라, 이번 업데이트에서는 문의 페이지와 심화 공략, 세계관, 자주 묻는 질문, 업데이트 노트를 새로 만들었습니다. 광고 스크립트는 이제 게임 소개·가이드·문의 페이지에서 조건 없이 로드되며, 게임 플레이 화면과 개인정보 안내 페이지에서는 로드하지 않습니다. 버전 표기도 라이브 기준인 v1.0.94로 통일했습니다. 이 변경은 아직 라이브에 배포되지 않았으며, 배포 전 검증이 필요합니다.</p><h2>v1.0.93 — 2026-12-05</h2><p>Cloudflare Worker 버전 #239가 배포되었습니다. 현지화된 게임 가이드와 화면별 랭킹 닉네임 검사가 추가되었고, 좁은 세로 화면에서 깅코트리 브레이커 소개가 겹치는 문제를 수정했습니다. D1 데이터베이스 연결은 그대로 유지됩니다. 이 버전부터 라이브 기준본은 Cloudflare에서 내려받은 Worker 번들이며, GitHub의 오래된 web/index.html은 라이브 소스가 아닙니다.</p><h2>2026-11-22 — 운영 기준본 동기화</h2><p>GitHub의 cloudflare/worker.js를 실제 운영 중인 Worker와 일치시켰습니다. 애드센스 기술 패치와 운영자·개인정보 문의 정보, 게임 시작 시 헤더 숨김 동작, 안정화된 깅코트리 탭 판정이 포함되었습니다. 이후의 운영 변경은 현재 운영본을 기준으로 하며, 오래된 초기 소스로 재생성하지 않습니다.</p><h2>2026-11-16 — 모바일 UI 개선</h2><p>모바일에서 게임 전환 탭을 숨기고, 방향 패드와 액션 버튼이 가려지던 문제를 수정했습니다. 데스크톱 화면은 그대로 유지됩니다.</p><h2>2026-11-10 — 검색과 접근성 개선</h2><p>인라인 이미지를 분리해 메인 페이지 크기를 줄이고, 깅코트리 페이지의 제목 구조를 정리했으며, 게임 소개 페이지의 다국어 가이드와 hreflang을 확장했습니다. 검색 엔진이 페이지를 더 잘 읽을 수 있도록 한 변경입니다.</p><h2>2026-11-02 — Worker v184</h2><p>Cloudflare Worker 버전 184가 배포되었습니다. 이 시점의 GitHub 소스와 운영 Worker의 일치 여부는 검증되지 않았으며, 이후 기준본 동기화 작업으로 이어졌습니다.</p><h2>v0.16.0 — 2026-10-11 (Android 레거시)</h2><p>기존 브라우저 게임을 Android WebView 앱으로 패키징한 버전입니다. 현재 정규 버전은 웹 게임이며, Android v0.16.0은 레거시 버전으로 보존하고 있습니다. 브라우저와 Android 앱의 승리 기록은 서로 다른 저장소를 사용하므로 자동으로 이전되지 않습니다.</p><h2>v0.1.0–v0.15.0 — 2026-08-11~13</h2><p>최초 플레이어블부터 BOOST 시스템, 20초 제한전, BGM과 결과 배너, 누적 승리 기록까지 초기 게임의 뼈대가 만들어진 시기입니다. 자세한 변경 내용은 CHANGELOG.md에서 확인할 수 있습니다.</p><h2>앞으로의 계획</h2><p>가장 먼저 할 일은 이번 P0 변경을 배포하고 애드센스에 다시 신청하는 것입니다. 그다음으로는 아직 열려 있는 모바일 입력 문제(방향 패드 판정, 터치 이동 일관성, 피격 피드백과 레이아웃)를 실기기에서 검증해 닫는 것이 목표입니다. 난이도별 HP와 감 과장 아이템 확률도 라이브 엔진과 대조해 확정할 예정입니다. 새로운 가이드와 세계관 페이지는 플레이어의 질문에 따라 계속 추가됩니다.</p>'
    }
  };
  const P0_PATHS = Object.keys(P0_PAGES);
  const INFO_PATHS = new Set(["/", "/en", "/zh", "/ja", "/about", "/en/about", "/zh/about", "/ja/about"]);
  const NAV_PATHS = new Set(["/", "/en", "/zh", "/ja", "/about", "/en/about", "/zh/about", "/ja/about", "/ginkgo", "/ginkgo/en", "/ginkgo/ja", "/ginkgo/zh", "/floor"]);
  const PRIVACY_OLD = "현재 게임 화면과 개인정보 안내 페이지에서는 Google AdSense 스크립트를 불러오지 않습니다. 광고 스크립트는 게시자 ID와 광고·개인정보·동의 준비 설정이 모두 활성화된 경우에만 게임 소개 페이지에서 로드됩니다.";
  const PRIVACY_NEW = "광고 스크립트는 게임 소개·가이드·문의 페이지에서 로드됩니다. 게임 플레이 화면과 개인정보 안내 페이지 자체에는 광고 스크립트를 로드하지 않습니다.";

  const GUIDE_HUB = '<section class="pb-extra-help" id="pb-p0-guides"><h2>심화 가이드</h2><p>기본 가이드에서 더 깊이 알고 싶다면 아래 페이지를 확인하세요.</p><ul><li><a href="/guide/pot-breaker-re">폿 브레이커 RE 심화 공략</a> — 시야, 벽 넘기, 화분 관리, 난이도별 차이</li><li><a href="/guide/ginkgo">깅코트리 브레이커 심화 공략</a> — 연속 성공, 상태 변화 주기, 랭킹</li><li><a href="/guide/floor">플로어 브레이커 심화 공략</a> — 네 진영, 감 과장의 가호, 차례 운영</li><li><a href="/guide/strategy">세 게임 공통 전략과 감 과장의 가호</a></li><li><a href="/world">CBZP 세계관과 캐릭터</a></li><li><a href="/faq">자주 묻는 질문</a></li><li><a href="/updates">업데이트 노트와 개발 일지</a></li><li><a href="/contact">문의하기</a></li></ul></section>';
  const HOME_STRIP = '<section class="pb-extra-help" id="pb-p0-home-guides"><h2>폿브레이커 가이드</h2><p><a href="/guide/pot-breaker-re">폿 브레이커 RE 공략</a> · <a href="/guide/ginkgo">깅코트리 공략</a> · <a href="/guide/floor">플로어 공략</a> · <a href="/guide/strategy">공통 전략</a> · <a href="/world">세계관</a> · <a href="/faq">자주 묻는 질문</a> · <a href="/updates">업데이트</a> · <a href="/contact">문의하기</a></p></section>';

  const previousFetch = worker_default.fetch;
  worker_default.fetch = async function(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = request.method;
    const publisherId = typeof env.ADSENSE_PUBLISHER_ID === "string" && /^ca-pub-\d{16}$/.test(env.ADSENSE_PUBLISHER_ID) ? env.ADSENSE_PUBLISHER_ID : PUBLISHER_ID;
    const adsScript = ADS_SCRIPT.replace(PUBLISHER_ID, publisherId);
    const adsMeta = ADS_META.replace(PUBLISHER_ID, publisherId);

    if ((method === "GET" || method === "HEAD") && P0_PAGES[path]) {
      const page = P0_PAGES[path];
      const html = p0Page(path, page.title, page.desc, page.body).replace(PUBLISHER_ID, publisherId);
      return new Response(method === "HEAD" ? null : html, { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300", "x-content-type-options": "nosniff" } });
    }

    const response = await previousFetch.call(worker_default, request, env, ctx);
    if (method !== "GET" || response.status !== 200) return response;
    const contentType = response.headers.get("content-type") || "";

    if (path === "/health" && contentType.includes("application/json")) {
      const body = await response.text();
      if (!body.includes('"version":"' + VERSION + '"')) {
        return new Response(body.replace('"version":"1.0.93"', '"version":"' + VERSION + '"'), { status: 200, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
      }
      return new Response(body, { status: 200, headers: response.headers });
    }

    if (path === "/sitemap.xml" && contentType.includes("xml")) {
      let xml = await response.text();
      const extra = P0_PATHS.map((p) => "<url><loc>" + SITE + p + "</loc></url>").join("");
      if (!xml.includes("/contact</loc>") && xml.includes("</urlset>")) xml = xml.replace("</urlset>", extra + "</urlset>");
      return new Response(xml, { status: 200, headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=300", "x-content-type-options": "nosniff" } });
    }
    if (path === "/sitemap.txt" && contentType.includes("text/plain")) {
      let txt = await response.text();
      if (!txt.includes("/contact")) txt = txt + P0_PATHS.map((p) => SITE + p).join("\n") + "\n";
      return new Response(txt, { status: 200, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=300", "x-content-type-options": "nosniff" } });
    }

    if (!contentType.includes("text/html")) return response;
    let html = await response.text();
    if (html.includes(MARK)) return new Response(html, { status: response.status, statusText: response.statusText, headers: response.headers });
    let changed = false;

    if (INFO_PATHS.has(path) && html.includes("</head>")) {
      if (!html.includes("adsbygoogle.js")) { html = html.replace("</head>", adsScript + "</head>"); changed = true; }
      if (!html.includes("google-adsense-account")) { html = html.replace("</head>", adsMeta + "</head>"); changed = true; }
    }
    if (/^\/(?:(?:en|zh|ja)\/)?privacy$/.test(path)) {
      if (html.includes(PRIVACY_OLD)) { html = html.replace(PRIVACY_OLD, PRIVACY_NEW); changed = true; }
      if (html.includes("최종 갱신: 2026-10-31")) { html = html.replace("최종 갱신: 2026-10-31", "최종 갱신: 2026-12-11"); changed = true; }
    }
    if (NAV_PATHS.has(path)) {
      const linked = html.replace(/(<a href="\/privacy"[^>]*>[\s\S]*?<\/a>)/, '$1<a href="/contact">문의하기</a>');
      if (linked !== html) { html = linked; changed = true; }
    }
    if (path === "/about" && html.includes("</main>") && !html.includes('id="pb-p0-guides"')) {
      html = html.replace("</main>", GUIDE_HUB + "</main>"); changed = true;
    }
    if (path === "/" && html.includes("</body>") && !html.includes('id="pb-p0-home-guides"')) {
      html = html.replace("</body>", HOME_STRIP + "</body>"); changed = true;
    }
    if (!changed) return new Response(html, { status: response.status, statusText: response.statusText, headers: response.headers });
    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.delete("etag");
    headers.set("cache-control", "no-store, max-age=0");
    return new Response(html, { status: response.status, statusText: response.statusText, headers });
  };
})();
