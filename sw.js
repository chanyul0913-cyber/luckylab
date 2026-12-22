// 로분소 서비스 워커: 홈 화면 추가(PWA)와 오프라인에서 마지막 화면 열기 지원
// 매주 바뀌는 회차 데이터는 '네트워크 우선'(실패 시 캐시), CDN 라이브러리·글꼴·아이콘은 '캐시 우선'
const VER = "robunso-14"; // 화면 파일 구조를 바꿨으면 이 버전을 1 올려 옛 캐시를 비운다
// version.json은 넣지 않음: 5분마다 새 버전을 서버에 직접 물어보는 용도라 저장할 필요가 없음
const CORE = ["./", "index.html", "style.css", "js/core.js", "js/fortune.js", "js/strategies.js", "js/backtest.js", "js/selftest.js", "js/tools.js", "js/number.js", "data.js", "dl.js", "rich.js", "manifest.webmanifest", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  // 같은 github.io 주소의 다른 사이트도 저장 공간을 함께 쓰므로, 우리 것(robunso-)의 옛 버전만 지운다
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("robunso-") && k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// 주소 뒤 ?v=… 는 배포마다 바뀌므로 빼고 파일 하나당 한 칸만 저장 (안 빼면 배포·새로고침마다 저장 공간이 계속 늘어남)
const save = (key, r) => { if (r.ok) { const c = r.clone(); caches.open(VER).then(c2 => c2.put(key, c)); } return r; }; // 오류 응답(404 등)은 저장 안 함
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  // 화면 이동(주소창 접근 등): 네트워크 우선 — 새 회차·새 화면이 바로 보이게, 실패 시 마지막 화면
  if (e.request.mode === "navigate") {
    // 페이지마다 자기 주소로 저장 (전엔 모두 "./"로 저장해 리포트 페이지가 첫 화면 자리를 덮어쓸 수 있었음)
    const key = url.origin + url.pathname;
    // cache:"no-cache" — 브라우저가 10분간 들고 있는 옛 페이지 대신 서버에 새 버전인지 꼭 물어봄 (바뀐 게 없으면 짧은 응답만 오가 빠름)
    e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => save(key, r)).catch(() => caches.match(key).then(h => h || caches.match("./"))));
    return;
  }
  const isCore = url.origin === location.origin && CORE.some(p => p !== "./" && url.pathname.endsWith("/" + p));
  const isCdn = url.hostname === "cdn.jsdelivr.net";
  if (!isCore && !isCdn) return; // 나머지(version.json 등)는 그냥 통과
  if (isCore) {
    const key = url.origin + url.pathname;
    // 주소의 ?v=배포번호가 저장해 둔 것과 같으면 내용도 같으므로 네트워크 없이 바로 (재방문 속도). 다르면(새 배포) 네트워크에서 받음
    e.respondWith(caches.match(key).then(hit => hit && url.search && hit.url === e.request.url ? hit
      : fetch(e.request).then(r => save(key, r)).catch(() => hit)));
  } else {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => save(e.request, r))));
  }
});
