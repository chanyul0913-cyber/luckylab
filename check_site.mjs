// 공개 전 자동 점검: 만들어진 사이트 폴더를 진짜 브라우저(크롬·엣지)로 열어 고장 난 화면이 공개되는 것을 막는다.
// 사용: node check_site.mjs _site [브라우저 실행 파일]   (내 PC: node check_site.mjs . "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe")
// 끝날 때: 0 = 정상, 1 = 화면 고장(공개 막음). 브라우저가 안 켜지는 등 점검 도구 쪽 문제는 경고만 하고 0 (당첨번호 반영까지 막지 않게)
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join, normalize } from "node:path";

const root = process.argv[2] || "_site", exe = process.argv[3] || "google-chrome", BASE = "/luckylab/";
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/json", ".png": "image/png" };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const toolFail = m => { console.log(`::warning::자동 점검을 못 했습니다(${m}) — 점검 없이 진행`); process.exit(0); };
if (typeof WebSocket === "undefined") toolFail(`Node ${process.version}에 WebSocket이 없음`);

// 실제 주소와 같은 /luckylab/ 아래에서 열어 봄
const missing = new Set();
const server = createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, "http://x").pathname);
  p = normalize(p.startsWith(BASE) ? p.slice(BASE.length) || "index.html" : "없음");
  if (p.endsWith("/") || p.endsWith("\\")) p += "index.html";
  try { const d = readFileSync(join(root, p)); r.writeHead(200, { "content-type": (TYPES[extname(p)] || "text/plain") + ";charset=utf-8" }); r.end(d); }
  catch { if (!q.url.includes("favicon") && !p.startsWith("version.json")) missing.add(q.url); r.writeHead(404); r.end(); } // version.json은 배포 때만 만들어짐
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const site = `http://127.0.0.1:${server.address().port}${BASE}`;

// 임시 브라우저 폴더(약 40MB)는 끝날 때 지운다. 중간에 강제로 꺼져 남은 1시간 넘은 것도 다음 실행 때 지움 (2026-12-22: C에 52개, 2.2GB가 쌓였음)
const wipe = d => { try { rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch {} };
for (const n of readdirSync(tmpdir())) if (/^robunso-check-\w{6}$/.test(n)) try { if (Date.now() - statSync(join(tmpdir(), n)).mtimeMs > 36e5) wipe(join(tmpdir(), n)); } catch {}
const prof = mkdtempSync(join(tmpdir(), "robunso-check-"));
let pid = 0; // 진짜 브라우저 번호: 엣지는 처음 켠 프로그램이 다른 번호로 갈아타서 browser.kill()로 안 꺼질 때가 있음
process.on("exit", () => { try { if (pid) process.kill(pid); } catch {} wipe(prof); });
const browser = spawn(exe, ["--headless=new", "--no-sandbox", "--no-first-run", "--remote-debugging-port=0", `--user-data-dir=${prof}`, "about:blank"], { stdio: "ignore", env: { ...process.env, TEMP: prof, TMP: prof } });
let spawnErr = false, wsUrl = ""; browser.on("error", () => spawnErr = true);
for (let i = 0; i < 150 && !wsUrl && !spawnErr; i++) { // 브라우저가 켜지면 이 파일에 접속 번호를 적어 둠
  await sleep(200);
  try { const [port, path] = readFileSync(join(prof, "DevToolsActivePort"), "utf8").trim().split("\n"); if (path) wsUrl = `ws://127.0.0.1:${port}${path}`; } catch {}
}
if (!wsUrl) { browser.kill(); toolFail("브라우저가 켜지지 않음"); }
const ws = new WebSocket(wsUrl);
await new Promise(r => { ws.onopen = r; ws.onerror = () => { browser.kill(); toolFail("브라우저에 연결하지 못함"); }; });
let id = 0; const wait = new Map(), thrown = {};
ws.onmessage = m => {
  const d = JSON.parse(m.data);
  if (d.id) { wait.get(d.id)?.(d); wait.delete(d.id); }
  else if (d.method === "Runtime.exceptionThrown") { const x = d.params.exceptionDetails; (thrown[d.sessionId] ??= []).push((x.exception?.description || x.text).split("\n")[0]); }
};
const send = (method, params = {}, sessionId) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params, sessionId })); });

pid = (await send("SystemInfo.getProcessInfo")).result?.processInfo?.find(p => p.type === "browser")?.id || 0;

// 화면 하나를 열고 식을 계산해 문제 목록을 돌려줌
async function check(path, expression) {
  const { result: { targetId } } = await send("Target.createTarget", { url: "about:blank" });
  const { result: { sessionId: s } } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Runtime.enable", {}, s); await send("Page.enable", {}, s);
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, s);
  await send("Page.navigate", { url: site + path }, s);
  const ready = `new Promise(r => { const f = () => document.readyState === "complete" && location.href !== "about:blank" ? r() : setTimeout(f, 100); f(); })`;
  const run = send("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression: `(async () => { await ${ready};
    const bad = await (${expression})();
    if (document.documentElement.scrollWidth > 390) bad.push("휴대폰 폭에서 가로로 넘침(" + document.documentElement.scrollWidth + ")");
    return bad; })()` }, s);
  const out = await Promise.race([run, sleep(60000).then(() => null)]);
  const v = out?.result?.result?.value, e = out?.result?.exceptionDetails;
  const bad = Array.isArray(v) ? v : [e ? (e.exception?.description || e.text).split("\n")[0] : "60초 안에 점검이 끝나지 않음"];
  await send("Target.closeTarget", { targetId });
  return bad.concat((thrown[s] || []).map(t => "오류: " + t)).map(b => `${path || "첫 화면"} — ${b}`);
}
const last = Math.max(...readdirSync(join(root, "report")).map(f => parseInt(f)).filter(Boolean));
const need = sel => `async () => { const n = document.querySelectorAll(${JSON.stringify(sel)}).length; return n ? [] : ["내용이 비어 있음: " + ${JSON.stringify(sel)}]; }`;
const PAGES = [
  ["", `async () => { const s = await selfTest(), bad = [...s.problems]; s.warnings.forEach(w => console.log(w));
    document.getElementById("qRandom").click();
    if (document.querySelectorAll("#sets .ball").length !== 30) bad.push("번호 뽑기 버튼을 눌러도 5게임이 나오지 않음");
    if (document.querySelectorAll("#latest .ball").length !== 7) bad.push("지난 회차 당첨번호가 나오지 않음");
    return bad.concat(await leakTest()); }`],
  ["tools.html", `async () => toolsTest()`],
  ["stats.html", `async () => document.querySelectorAll("svg rect").length ? numTest() : ["그래프가 비어 있음"]`],
  [`report/${last}.html`, need(".balls .ball")],
  ["report/", need("a[href$='.html']")],
  ["method.html", need("main h1")],
];
let bad = [];
for (let t = 1; t <= 2; t++) { // 우연한 실패(통신 끊김 등)로 막지 않게, 문제가 있으면 한 번 더 해 보고 판단
  missing.clear(); bad = [];
  for (const p of PAGES) bad.push(...await check(...p));
  bad.push(...[...missing].map(u => `없는 파일을 부름: ${u}`));
  if (!bad.length) break;
  console.log(`${t}번째 점검에서 문제 ${bad.length}개:\n- ${bad.join("\n- ")}`);
}
ws.onerror = null; // 이제부터 연결이 끊기는 것은 정상(브라우저를 닫음) — 안 끄면 고장 난 화면도 "점검 못 함"으로 통과됨
await Promise.race([send("Browser.close"), sleep(3000)]); browser.kill(); server.close();
if (bad.length) { console.log(`::error::화면 점검 실패 — 공개하지 않습니다. ${bad.slice(0, 5).join(" / ")}`); process.exit(1); }
console.log(`✅ 화면 ${PAGES.length}개 점검 통과 (제${last}회까지)`); process.exit(0);
