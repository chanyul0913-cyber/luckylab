// 로분소 5/5 — 자가 점검 selfTest()와 첫 백테스트 시작
// 여러 파일이지만 순서대로 읽히는 한 덩어리 프로그램이다 (index.html의 <script> 순서를 바꾸지 말 것)
"use strict";
// ---------- 자가 점검 (어떤 AI 도구로 고쳤든 수정 후 브라우저 콘솔에서 await selfTest() 실행) ----------
// problems가 비어 있어야 정상. 화면 상태(게임 선택 등)는 건드리지 않음
window.selfTest = async function selfTest() {
  await LUNAR;
  const problems = [], warnings = [], ok6 = s => Array.isArray(s) && s.length === 6 && new Set(s).size === 6
    && s.every((x, i) => Number.isInteger(x) && x >= 1 && x <= 45 && (!i || s[i - 1] < x));
  // 1) 데이터: 회차 연속, 번호 형식, 7일 간격
  D.forEach((d, i) => {
    if (d.no !== i + 1) problems.push(`데이터: ${i + 1}번째 회차 번호가 ${d.no}`);
    if (!ok6(d.n) || d.n.includes(d.b)) problems.push(`데이터: ${d.no}회 번호 이상`);
    if (i && (drawDay(d) - drawDay(D[i - 1])) / 864e5 !== 7) warnings.push(`데이터: ${d.no}회가 직전 회차와 7일 간격이 아님`);
  });
  if (!LAST.sales && !LAST.w1) warnings.push(`데이터: ${LAST.no}회 당첨금 집계 전 (다음 자동 갱신 때 채워짐)`);
  // 2) 전략 목록: 묶음에 빠짐·중복 없음, 설명 있음
  const g = GROUPS.flatMap(x => x[1]);
  if (g.length !== new Set(g).size || g.slice().sort().join() !== SKEYS.slice().sort().join()) problems.push("전략: GROUPS와 STRATS가 맞지 않음");
  SKEYS.forEach(k => { if (!STRATS[k][0] || !STRATS[k][1]) problems.push(`전략: ${k} 이름/설명 없음`); });
  // 3) 전략마다 30번씩 뽑아 6개 형식 + 제외 규칙(okShape) 통과 확인
  for (const k of SKEYS) {
    if (k === "btop") continue; // 다른 전략으로 연결될 뿐 자체 함수 없음
    if (PROFILE.includes(k) && !saju) { warnings.push(`전략: ${k}는 내 정보가 없어 건너뜀`); continue; }
    if (k === "deep" && !dl) { warnings.push("전략: deep은 dl.js가 최신 회차가 아니라 건너뜀"); continue; }
    if ((k === "manse" || k === "celeb") && !window.Solar) { warnings.push(`전략: ${k}는 만세력 라이브러리가 없어 건너뜀`); continue; }
    const R = rng(hashStr(k) + 1);
    for (let t = 0; t < 30; t++) {
      let s, tries = 0;
      try { do s = STRATS[k][2](R, LIVE, t % 10); while (++tries < 5000 && !okShape(s)); }
      catch (e) { problems.push(`전략: ${k} 실행 오류 ${e.message}`); break; }
      if (!ok6(s)) { problems.push(`전략: ${k}가 잘못된 번호 ${s}`); break; }
      if (!okShape(s)) { problems.push(`전략: ${k}가 제외 규칙을 못 통과 ${s}`); break; }
    }
  }
  // 4) 부가 데이터
  if (DATA_STALE) warnings.push(`데이터: 제${N + 1}회가 아직 반영되지 않음 (자동 갱신 확인 필요)`);
  if (window.LOTTO_DL && LOTTO_DL.last !== N) warnings.push(`딥러닝: dl.js가 ${LOTTO_DL.last}회 기준 (최신 ${N}회, 다음 학습 때 갱신)`);
  if (!RICH) warnings.push("세계 부자: rich.js가 없어 2026 연간 순위로 표시 중");
  if (window.LOTTO_RICH && window.LOTTO_RICH.ver !== undefined && window.LOTTO_RICH.ver !== 1)
    problems.push(`세계 부자: rich.js 형식 버전(${window.LOTTO_RICH.ver})이 화면(1)과 다름 — 화면을 먼저 고쳐야 함`);
  // 5) 백테스트 계산 완료와 숫자 이상 여부
  for (let w = 0; btBusy && w < 100; w++) await new Promise(r => setTimeout(r, 300));
  if (btBusy) problems.push("백테스트: 30초 안에 끝나지 않음");
  Object.entries(BT).forEach(([k, r]) => { if (!r.n || !isFinite(r.hit / r.n)) problems.push(`백테스트: ${k} 결과 이상`); });
  // 6) 유닛 검사: 계산 엔진의 기본 약속들 (2026-11-12 — selfTest를 유닛 테스트로 확장)
  {
    const r1 = rng(12345), r2 = rng(12345);
    const a1 = [r1(), r1(), r1()], a2 = [r2(), r2(), r2()];
    if (a1.join() !== a2.join() || !a1.every(v => v >= 0 && v < 1)) problems.push("유닛: rng 같은 시드 → 같은 수열(0 이상 1 미만)이 아님");
    if (typeof hashStr("가") !== "number" || hashStr("가") !== hashStr("가")) problems.push("유닛: hashStr 같은 입력에 같은 숫자가 아님");
    const bad = [[1, 2, 3, 4, 5, 6], [5, 10, 15, 20, 25, 30], [1, 4, 6, 8, 9, 10]];   // 3연속 · 등차 · 구간 몰림+합성수 5개
    if (bad.some(b => okShape(b))) problems.push("유닛: okShape가 규칙 위반 조합을 통과시킴");
    let good = null;
    try { for (let t = 0; t < 500 && !good; t++) { const s = STRATS.balance[2](rng(t + 1), LIVE, t % 10); if (okShape(s)) good = s; } } catch {}
    if (!good) warnings.push("유닛: balance로 okShape 통과 조합을 못 만들어 건너뜀"); else if (!okShape(good)) problems.push("유닛: okShape가 옳은 조합을 거름");
    const qw = quantumWeights(freq, c50, gap, N);
    if (!NUMS.every(k => Number.isFinite(qw[k]) && qw[k] >= 0)) problems.push("유닛: quantumWeights에 음수·비정상 값");
    const fz = finishBT({ a: { hit: 8, n: 10, g: Int8Array.from([1, 1, 1, 1, 1, 0, 1, 0, 2, 0, -1, -1, -1, -1, -1]) }, b: { hit: 0, n: 0, g: new Int8Array(5).fill(-1) } });
    if (fz.b || fz.a.rd !== 2 || fz.a.ss !== 34 || !Number.isFinite(btZ(fz.a))) problems.push("유닛: finishBT·btZ(회차별 분산 z) 계산 이상");
    const pS = popNew(), pR = rng(9); for (let i = 0; i < 600; i++) { const n = quick6(pR); popAdd(pS, { n, pop: 1 + (n.includes(7) ? .03 : 0) - (n.includes(29) ? .03 : 0) }); } // 7번은 많이, 29번은 적게 팔리는 가짜 세상
    const pt = popFit(pS); if (Math.abs(pt[7] - .071) > .005 || Math.abs(pt[29] + .071) > .005 || NUMS.some(k => k !== 7 && k !== 29 && Math.abs(pt[k]) > .005) || popFit(popNew()).some(Boolean)) problems.push("유닛: 번호별 인기도(popFit) 계산 이상");
    if (!LIVE.popW.slice(1).every(v => v > 0 && isFinite(v)) || D.filter(d => d.pop).length < N - 270) problems.push("데이터: 5등 당첨자 수가 없어 덜 나누기형이 무작위로 뽑음");
    const pg = parseGames("로또 6/45 제1251회 분석 조합\n1. 2 15 20 32 40 43 (유명인사주형)\n2. 45 1 7 15 19 37\n3. 1 2 3 4 5 46\nhttps://x.io/0913/");
    if (pg.games.length !== 2 || pg.games[1].join() !== "1,7,15,19,37,45" || pg.bad.join() !== "4") problems.push("유닛: parseGames(당첨 확인 번호 읽기) 이상");
    if ([[6, 0], [5, 1], [5, 0], [4, 1], [3, 0], [2, 1]].map(([h, b]) => prizeRank(h, b)).join() !== "1,2,3,4,5,0") problems.push("유닛: prizeRank(등수 계산) 이상");
    const wf = withFix(pick6, rng(3), 0, new Set([7, 40]), new Set([1, 2, 3])), focR = rng(5), fp = focusPool([[7, 40]], 2, focR, LIVE, new Set([1, 2, 3]));
    const fpk = focusPick(fp.filter(x => x !== 7 && x !== 40), [], [], focR, LIVE, [7, 40]);
    if (!ok6(wf) || !wf.includes(7) || !wf.includes(40) || wf.some(x => x < 4) || fixPossible(new Set([1, 2, 3]), new Set())) problems.push("유닛: 고정수·제외수(withFix) 이상");
    if (fp.some(x => x < 4) || !ok6(fpk) || !fpk.includes(7) || !fpk.includes(40)) problems.push("유닛: 모아서 뽑기 고정수·제외수 이상");
    const L0 = D[N - 1], br = buyResult({ no: N, g: [L0.n, [...L0.n.slice(0, 5), L0.b], [...L0.n.slice(0, 3), ...NUMS.filter(x => !L0.n.includes(x) && x !== L0.b).slice(0, 3)]] });
    if (br.r.join() !== "1,2,5" || br.best !== 1 || br.sum !== prizeAmt(L0, 1) + prizeAmt(L0, 2) + 5000 || buyResult({ no: N + 1, g: [L0.n] }) !== null) problems.push("유닛: 구매 기록 등수 계산 이상");
    if ([1, 4, 5].map(k => prizeAmt(D[87], k)).join() !== [D[87].a1, 63321, 5000].join() || prizeAmt(D[0], 5) !== 10000 || prizeAmt(D[400], 4) !== 50000) problems.push("유닛: 초기 회차 4·5등 금액 이상");
    const bs = buyStat([{ no: N, g: [L0.n, L0.n] }, { no: 1, g: [D[0].n] }].map(e => [e, buyResult(e)]));
    if (bs.hit.join() !== "0,0,0,0,0,0,3" || bs.mon[D[0].ymd.slice(0, 6)].cost !== 2000 || bs.mon[L0.ymd.slice(0, 6)].cost !== 2000 || bs.mon[L0.ymd.slice(0, 6)].got !== 2 * prizeAmt(L0, 1)) problems.push("유닛: 구매 성적표 계산 이상");
    if (cleanBuy([{ no: 1, at: 1, g: [[1, 2, 3, 4, 5, 6]] }, { no: 1, at: 1, g: [[1, 2, 3, 4, 5, "<b>"]] }, { no: "1", at: 1, g: [] }, null]).length !== 1 || cleanBuy({}).length) problems.push("유닛: 구매 기록 검사(cleanBuy) 이상");
    if (payDue(D[1203]).toISOString().slice(0, 10) !== "2026-12-28" || payDue(D[1211]).toISOString().slice(0, 10) !== "2027-02-22" || payNote(L0, [0, 0]) !== "" || !payNote(L0, [0, 5]).includes("판매점") || !payNote(D[99], [1]).includes("지났")) problems.push("유닛: 당첨금 받을 기한(payDue) 이상"); // 동행복권 미지급당첨금 표의 실제 기한
    const qa = parseTicketQR("https://m.dhlottery.co.kr/qr.do?method=winQr&v=1125m152023263944m070827293643m161722303743m010821273639m2533344044450000000645"), // 실제 용지 형식(5게임 + 꼬리 숫자)
      qb = parseTicketQR("http://qr.dhlottery.co.kr/?v=0949q142135364044n0000000000001904598894");
    if (!qa || qa.no !== 1125 || qa.g.length !== 5 || qa.g[4].join() !== "25,33,34,40,44,45" || !qb || qb.no !== 949 || qb.g.length !== 1 || qb.g[0].join() !== "14,21,35,36,40,44") problems.push("유닛: 용지 QR 읽기 이상");
    if (parseTicketQR("https://example.com/?v=1125m152023263944") || parseTicketQR("https://m.dhlottery.co.kr/?v=1125m152023263999") || parseTicketQR(null)) problems.push("유닛: 용지 QR이 잘못된 주소·번호를 통과시킴");
    const wasFC = btFromCache, keepBT = { ...BT }; saveBTCache(); const okc = loadBTCache(); btFromCache = wasFC; Object.assign(BT, keepBT);   // 캐시 저장→읽기 왕복(캐시에는 회차별 기록 g가 없으므로 원래 값으로 되돌림)
    if (!okc) problems.push("유닛: 백테스트 캐시 저장→읽기 실패");
  }
  const res = { ok: !problems.length, problems, warnings };
  console.log(res.ok ? "✅ selfTest 통과" : "❌ selfTest 문제 발견", res);
  return res;
};
// 딥러닝 회차별 기록(dlhist.json): 50회마다 다시 학습한 모델이 '그 회차 전에' 낸 예측 — 딥러닝도 다른 전략처럼 백테스트하기 위함
let DLH = null;
async function loadDLH() {
  if (DLH || !dl) return DLH;
  try {
    const h = await (await fetch(`dlhist.json?n=${N}`)).json();
    if (h.last === N && h.from === BT_START && h.p.length === N - BT_START + 1) DLH = h; // 최신 회차까지 빠짐없이 있을 때만 사용
  } catch {} // 없거나 못 받으면 예전처럼 최근 100회 성적만 표시
  return DLH;
}
function runBaseBT() { // 기본 전략 백테스트 전체 다시 계산 (캐시 무시)
  Object.keys(BT).forEach(k => delete BT[k]);
  btProfileKey = null;
  btFromCache = false; btBusy = true; renderBT();
  loadDLH().then(() => startBT(DLH ? baseKeys.concat("deep") : baseKeys, res => { Object.assign(BT, res); btBusy = false; computeMeta(); saveBTCache(); renderBT(); backtestProfile(); }));
}
btBusy = true; renderBT(); // 사주 계산 파일을 기다리는 동안 '계산 중'
LUNAR.then(() => {
  btBusy = false; baseKeys = findBaseKeys(); window.btReady = true;
  if (loadBTCache()) { renderBT(); backtestProfile(); } // 같은 코드·같은 회차면 지난 결과를 그대로 표시
  else runBaseBT();
});
// 백테스트에 미래 번호가 섞이지 않는지 시험 (공개 전 점검 check_site.mjs가 부름, 10초쯤 걸림). 정상이면 [].
// 1) 워커에는 전역 통계(freq·LAST 등)가 없으므로, 전략이 그것을 쓰면 워커 성적에서 게임이 빠짐
// 2) T회 뒤 당첨번호를 전부 가짜로 바꿔 다시 뽑아도 T+1회까지 뽑은 번호의 성적이 그대로여야 함
// 내 정보가 필요한 전략(PROFILE)은 가짜 생일로 잠깐 계산해 시험하고, 화면의 내 정보·성적은 건드리지 않음
async function leakTest(T = 1000) {
  const bad = [], idle = async () => { while (btBusy) await new Promise(r => setTimeout(r, 100)); };
  await LUNAR; await idle();
  if (btFromCache) { runBaseBT(); await idle(); }
  if (!window.__btViaWorker) return [`백테스트: 워커가 돌지 않음(${window.__btWerr || "이유 모름"})`];
  const keys = (DLH ? baseKeys.concat("deep") : baseKeys).concat(window.Solar ? PROFILE : []), mine = saju, base = { ...BT }, me = window.Solar && calcSaju({ name: "", cal: "solar", leap: false, y: 1990, m: 5, d: 15, h: "10", mi: "0" }), orig = {}, picks = {}, real = D.map(d => d.n), R = rng(T);
  if (window.Solar) {
    me.west = calcWest(me.solar);
    saju = me; try { Object.assign(base, await new Promise(done => startBT(PROFILE, done))); } finally { saju = mine; }
  }
  keys.forEach(k => { if (!base[k] || base[k].n !== 5 * (N - BT_START + 1)) bad.push(`백테스트: ${k}가 못 뽑은 게임이 있음 — 전략 함수가 기준값 c가 아닌 전역 값을 쓰는지 확인`); });
  keys.forEach(k => { orig[k] = STRATS[k][2]; picks[k] = []; STRATS[k][2] = (r, c, g) => picks[k][c.pastSet.size * 5 + g] = orig[k](r, c, g); }); // pastSet.size = 지금까지 지난 회차 수
  try {
    for (let i = T; i < N; i++) D[i].n = quick6(R);
    if (window.Solar) saju = me;
    await new Promise(done => runBacktest(keys, done));
  } finally { saju = mine; real.forEach((n, i) => D[i].n = n); keys.forEach(k => STRATS[k][2] = orig[k]); }
  keys.filter(k => base[k]).forEach(k => { for (let j = (BT_START - 1) * 5; j < (T + 1) * 5; j++) {
    const n = real[Math.floor(j / 5)], p = picks[k][j];
    if (!p || p.filter(x => n.includes(x)).length !== base[k].g[j]) { bad.push(`백테스트: ${k}에 미래 번호가 섞임(제${Math.floor(j / 5) + 1}회)`); break; }
  } });
  return bad;
}
