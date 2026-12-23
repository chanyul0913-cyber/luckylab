// 로분소 3/5 — 전략 목록(STRATS·GROUPS), 제외 규칙, 번호 뽑기·복사·공유, 사주 입력·목록
// 여러 파일이지만 순서대로 읽히는 한 덩어리 프로그램이다 (index.html의 <script> 순서를 바꾸지 말 것)
"use strict";
// ---------- 전략 ----------
function pick6(R, w) { // 가중치 w로 비복원 6개 (w 없으면 균등)
  const pool = NUMS.slice(), ws = pool.map(k => w ? w[k] : 1), out = [];
  while (out.length < 6) { let t = ws.reduce((a, b) => a + b, 0) * R(), i = 0;
    while ((t -= ws[i]) > 0 && i < pool.length - 1) i++;
    out.push(pool.splice(i, 1)[0]); ws.splice(i, 1); }
  return out.sort((a, b) => a - b);
}
// 피셔-예이츠 섞기 (sort에 무작위 비교함수를 쓰면 브라우저 상태에 따라 결과가 달라질 수 있음)
const shuffle = (a, R) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// 사람들이 몰리는 조합 회피 + 역대 형태 범위
function okShape(s, c = LIVE) {
  if (s.length !== 6 || new Set(s).size !== 6) return false;           // 안전장치: 서로 다른 6개
  if (s.filter(x => x >= 32).length < 2) return false;                 // 생일(1~31)만의 조합 회피
  if (s.some((x, i) => i >= 2 && x - s[i - 1] === 1 && s[i - 1] - s[i - 2] === 1)) return false; // 3연속
  const d = s[1] - s[0]; if (s.every((x, i) => !i || x - s[i - 1] === d)) return false;       // 등차수열
  if (new Set(s.map(x => Math.min(4, (x - 1) / 10 | 0))).size < 3) return false;               // 한 구간 몰림
  const sm = s.reduce((a, b) => a + b, 0); if (sm < c.qlo || sm > c.qhi) return false;
  // 사용자 지정 제외 규칙
  const pr = s.filter(x => PRIMES.has(x)).length;
  if (pr === 0 || pr >= 5) return false;                                // 소수 0개 또는 5개 이상
  if (s.filter(x => x > 1 && !PRIMES.has(x)).length >= 5) return false; // 합성수 5개 이상 (1은 제외)
  if (new Set(s.map(x => Math.min(4, (x - 1) / 10 | 0))).size === 5) return false; // 공 색상 5가지 모두
  const row = {}; s.forEach(x => row[(x - 1) / 7 | 0] = (row[(x - 1) / 7 | 0] || 0) + 1);
  const rmax = Math.max(...Object.values(row));
  if (rmax === 1 || rmax >= 4) return false;                            // 용지 가로줄(7칸) 최대 개수 1개 또는 4개 이상
  const colc = {}; s.forEach(x => colc[(x - 1) % 7] = (colc[(x - 1) % 7] || 0) + 1);
  if (Math.max(...Object.values(colc)) >= 4) return false;              // 용지 세로줄 최대 개수 4개 이상
  if (s.filter(x => x % 3 === 0).length >= 5) return false;             // 3의 배수 5개 이상
  if (s.filter(x => x % 5 === 0).length >= 4) return false;             // 5의 배수 4개 이상
  if (s.filter(x => c.prev.includes(x)).length >= 3) return false;      // 이월수(직전 회차 번호) 3개 이상
  return !c.pastSet.has(s.join(","));                                  // 역대 1등 조합 그대로 회피
}
const PRIMES = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43]);
const overdueOf = gp => [...NUMS].sort((a, b) => gp(b) - gp(a) || a - b).slice(0, 5);
const overdue = overdueOf(gap);
const STRATS = {
  balance: ["전체 통계 균형형", "역대 출현 빈도를 가중치로 사용", (R, c = LIVE) => pick6(R, c.freq)],
  recent: ["최근 50회 참고형", "최근 50회 출현 횟수 + 1을 가중치로 사용", (R, c = LIVE) => pick6(R, c.c50.map(v => v + 1))],
  overdue: ["미출현 포함형", `장기 미출현 상위 5개(${overdue.join(", ")}) 중 2개 + 나머지 무작위`, (R, c = LIVE) => {
    const o = shuffle(c.overdue, R).slice(0, 2);
    const pool = NUMS.filter(x => !c.overdue.includes(x)), a = []; // 나머지 4개는 미출현 상위 5개를 뺀 40개에서
    while (a.length < 4) a.push(pool.splice(Math.floor(R() * pool.length), 1)[0]);
    return [...o, ...a].sort((x, y) => x - y); }],
  spread: ["구간 분산형", "1-10·11-20·21-30·31-40·41-45 다섯 구간 중 4곳을 골라 하나씩 + 같은 4구간에서 2개 더 (공 색상 4가지)", R => {
    const zones = shuffle([[1, 10], [11, 20], [21, 30], [31, 40], [41, 45]], R).slice(0, 4);
    const s = zones.map(([a, b]) => a + Math.floor(R() * (b - a + 1)));
    const pool = zones.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i)).filter(x => !s.includes(x));
    while (s.length < 6) s.push(pool.splice(Math.floor(R() * pool.length), 1)[0]);
    return s.sort((a, b) => a - b); }],
  quiet: ["덜 나누기형", "사람들이 적게 사는 번호에 가중치 — 회차별 판매량과 5등 당첨자 수로 추정한 번호별 인기도를 씁니다. 맞힐 확률을 높이는 전략이 아니라, 1등이 됐을 때 나눌 사람을 줄여(추정 평균 약 10%) 받는 돈을 늘리려는 전략입니다", (R, c = LIVE) => pick6(R, c.popW)],
  random: ["무작위 혼합형", "완전 무작위 (형태 필터만 적용)", R => pick6(R)],
  markov: ["마르코프 전이형", `직전 회차(${LAST.n.join(", ")}) 번호 다음 회차에 자주 나온 번호에 가중치 (GitHub 예측 프로젝트들의 '이전 회차 → 다음 회차' 방식)`, (R, c = LIVE) => pick6(R, c.markovW)],
  quantum: ["양자 확률진폭형", "양자역학을 빗댄 모델: 역대 빈도와 최근 빈도를 두 경로의 진폭으로 보고, 미출현 기간을 위상차로 간섭시켜 |ψ|²에 비례해 '측정'. 측정은 운영체제 하드웨어 난수 사용 (실제 양자 난수 아님)", (R, c = LIVE) => pick6(R, c.qW)],
  deep: ["딥러닝 LSTM형", "GitHub 인기 예측 프로젝트(LotteryAi 등)와 같은 방식: 직전 10회를 보고 다음 회차를 예측하는 LSTM 신경망 5개(시작값만 다름)를 매주 GitHub 서버에서 학습해 평균낸 예측 확률로 가중치. 과거 검증상 이 확률은 실제 출현과 관계가 없어 재미용입니다. 백테스트는 50회마다 그때까지의 데이터로만 다시 학습한 모델의 예측으로 계산(미래 데이터 차단)",
    (R, c = LIVE) => { const p = c.dlP, avg = p.reduce((a, b) => a + b, 0) / 45; return pick6(R, [0, ...p.map(v => (v / avg) ** 4)]); }],
  saju: ["사주 오행형", "내 사주의 부족한 오행 + 추첨일 일진 오행 번호에 가중치를 두고 누를 때마다 새로 뽑습니다", (R, c = LIVE) => pick6(R, c.sajuW)],
  zodiac: ["별자리형", "내 태양 별자리 번호(양자리 1 … 물고기자리 12)와 12씩 더한 수, 같은 원소 별자리 번호, 추첨일 별자리 번호에 가중치", (R, c = LIVE) => pick6(R, c.zw)],
  astro: ["점성술형", "번호를 한 자리로 줄인 수(수비학)가 내 별자리 지배행성·태어난 요일 행성·생명수·추첨일 행성의 수와 같으면 가중치", (R, c = LIVE) => pick6(R, c.aw)],
};
// 만세력형: 내 정보 없이, 이번 추첨 시각(토 20:35)의 사주 8글자로 번호 가중치를 정함 (그 주 기운은 같고, 번호는 누를 때마다 새로 뽑음)
let manseCache;
function manse() {
  if (manseCache !== undefined) return manseCache;
  if (!window.Solar) return null; // 라이브러리 로딩 실패 시 다음에 다시 시도
  return manseCache = manseAt(drawDate);
}
function manseAt(date) {
  // 서울 경도 보정 30분: 20:35 → 20:05 (술시)
  const t = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 20, 5);
  const ec = Solar.fromDate(t).getLunar().getEightChar();
  const pil = [ec.getYear(), ec.getMonth(), ec.getDay(), ec.getTime()].map((s, i) => ({ name: ["년", "월", "일", "시"][i], gan: GAN.indexOf(s[0]), ji: JI.indexOf(s[1]), hanja: s }));
  const cnt = Object.fromEntries(OHS.map(o => [o, 0]));
  pil.forEach(x => { cnt[GAN_OH[x.gan]]++; cnt[JI_OH[x.ji]]++; });
  // 60갑자 순번(갑자 1 … 계해 60). 45를 넘으면 45를 뺌
  const gz = x => { for (let i = 0; i < 60; i++) if (i % 10 === x.gan && i % 12 === x.ji) return i + 1; };
  const key = pil.map(x => x.hanja).join("");
  const nums = [...new Set(pil.map(x => { const v = gz(x); return v > 45 ? v - 45 : v; }))];
  const w = Array(46).fill(0); NUMS.forEach(n => w[n] = 1 + cnt[numOh(n)] + (nums.includes(n) ? 3 : 0)); // 강한 기운을 따름
  return { pil, cnt, nums, w, key };
}
STRATS.manse = ["만세력형", "내 정보 없이, 이번 추첨 시각(토 20:35)의 년·월·일·시 4기둥을 만세력으로 뽑아, 그 시각에 강한 오행의 번호(끝자리 하도 수리)와 각 기둥의 60갑자 순번 번호에 가중치. 이번 주 기운을 반영하며 누를 때마다 새 번호가 나옵니다",
  (R, c = LIVE) => pick6(R, c.manseW)];
// 유명인사주형: 유명인 전원을 추첨일(토요일) 기준 SAJOO식 운세 점수로 채점, 게임 순서대로 상위 명 배정 (10게임 = 1~10위)
STRATS.celeb = ["유명인사주형", "아래 유명인·세계 부자 TOP10 사주를 추첨일 토요일 기준 오늘의 운세 점수로 채점합니다 (SAJOO 방식: 일간 기준 일진 십신 + 지지 육합·삼합·충 + 오행 생극 + 용신운 + 천간합). 1게임은 운세 1위, 2게임은 2위 … 10게임은 10위 — 게임 순서의 유명인 사주 오행 가중치로 뽑습니다 (반복 없음). 누를 때마다 새 번호가 나옵니다. 운세 점수는 1등 확률과 무관",
  (R, c = LIVE, gi = 0) => { const p = c.celebPlan; if (!p || !p.top.length) return pick6(R);
    const t = p.top[Math.min(gi, p.top.length - 1)]; return pick6(R, ohWeights(t.c.cnt, p.draw).w); }];
// 실시간 추천에 쓰는 기준값 (백테스트는 회차마다 그 시점까지의 값으로 같은 함수를 부름)
const LIVE = { qlo: q(0.1), qhi: q(0.9), prev: LAST.n, pastSet, freq, c50, overdue, markovW, qW,
  get sajuW() { return saju.w; }, get zw() { return saju.west.zw; }, get aw() { return saju.west.aw; }, get manseW() { return manse().w; },
  get celebPlan() { return celebPlan(); }, get dlP() { return dl.p; },
  get popW() { return this.pw || (this.pw = popWeights(D.reduce((S, d) => (popAdd(S, d), S), popNew()))); } };
STRATS.btop = ["백테스트형", "아래 백테스트 표에서 3개 이상 맞힌 비율(3+)이 높은 전략을 순위대로 게임에 배정: 1게임=1위, 2게임=2위 … 10게임=10위 (반복 없음, 동률이면 평균 일치가 높은 쪽). 후보 전략 수보다 게임이 많으면 남는 게임은 비워 둠. 딥러닝도 50회마다 다시 학습한 회차별 기록으로 다른 전략과 똑같이 비교. 순위 차이는 우연 범위이며, 이 방식 자체의 성적도 백테스트 표에 나옵니다", null];
const popWeights = S => popFit(S).map(t => Math.exp(-20 * t)); // 20: 평균 인기도 약 0.90배. 더 키우면 29번이 게임 절반 넘게 나와 번호가 다 비슷해짐
const PROFILE = ["saju", "zodiac", "astro"]; // 내 정보가 필요한 전략
const SKEYS = Object.keys(STRATS);
const GROUPS = [["통계형", ["balance", "recent", "overdue", "spread"]], ["AI·모델형", ["deep", "markov", "quantum"]], ["당첨금형", ["quiet"]], ["백테스트형", ["btop"]],
  ["동양 역학형", ["manse", "saju", "celeb"]], ["서양 점성형", ["zodiac", "astro"]], ["무작위", ["random"]]];
const optLabel = k => STRATS[k][0] + (PROFILE.includes(k) ? " (내 정보 필요)" : "");
console.assert(GROUPS.flatMap(g => g[1]).sort().join() === SKEYS.slice().sort().join(), "전략 묶음 누락");
const optHtml = sel => GROUPS.map(([g, ks]) => `<optgroup label="${g}">`
  + ks.map(k => `<option value="${k}"${k === sel ? " selected" : ""}>${optLabel(k)}</option>`).join("") + "</optgroup>").join("")
  + `<optgroup label="번호 모으기"><option value="__focus"${sel === "__focus" ? " selected" : ""}>🎯 모아서 뽑기</option></optgroup>`; // 전략이 아니라 다른 게임 번호를 모으는 방식이라 STRATS·백테스트에는 없음
$("stratHelp").innerHTML = GROUPS.map(([g, ks]) => `<b style="color:var(--accent-text)">${g}</b><br>` + ks.map(k => `<b>${optLabel(k)}</b> — ${STRATS[k][1]}`).join("<br>")).join("<br><br>") + "<br>"
  + "<br>모든 전략에 공통으로, 1~31만으로 된 조합·세 번호 연속·등차수열·한 구간 몰림·역대 1등 조합을 거르고 게임끼리 3개 이상 겹치지 않게 합니다.<br><br><b>🎯 모아서 뽑기</b> — 다른 게임과 상관없이 무작위로 10~15개 번호 묶음을 만들고, 모아서 뽑기를 고른 게임들은 모두 이 묶음 안에서 6개씩 고릅니다(서로 4개까지 겹칠 수 있음). 여러 줄에 흩어져 맞는 대신 한 줄에 몰려 맞게 하려는 방식이며, 한 줄의 1등 확률은 다른 전략과 똑같습니다. 한 게임만 고르면 묶음이 하나뿐이라 무작위 혼합형과 거의 같고, 2게임 이상 고를 때 '모으는' 효과가 납니다.<br><b>추가 제외 규칙</b> — 합성수 5개 이상 · 공 색상 5가지가 모두 들어간 조합 · 소수 0개 또는 5개 이상 · 용지 가로줄(1~7, 8~14 …) 한 줄에 4개 이상이거나 6개가 모두 다른 줄인 조합 · 용지 세로줄(1·8·15 …) 한 줄에 4개 이상 · 3의 배수 5개 이상 · 5의 배수 4개 이상 · 직전 회차 번호(이월수) 3개 이상. 이 규칙들은 취향에 따른 필터이며 1등 확률을 바꾸지 않습니다.";
$("gameCount").innerHTML = Array.from({ length: 10 }, (_, i) => `<option${i === 4 ? " selected" : ""}>${i + 1}</option>`).join("");
$("allStrat").innerHTML = `<option value="">게임별로 고르기</option><option value="__saju">🔮 내 사주 맞춤 배분</option><option value="__top3">🏆 이번 주 화제의 전략 TOP3</option>` + optHtml("");

// ---------- 사주 맞춤 배분 ----------
// 채워야 할 오행(가중치가 큰 오행)에 어울리는 전략으로 게임을 나눔. 명리 해석상 '어울림'이며 확률 차이는 없음
const OH_STRATS = { 목: ["recent", "deep"], 화: ["quantum", "random"], 토: ["balance", "spread"], 금: ["markov", "manse"], 수: ["overdue", "zodiac", "astro"] };
const OH_MEAN = { 목: "성장·새 흐름", 화: "변화·폭발력", 토: "안정·중심", 금: "규칙·결단", 수: "흐름·때를 기다림" };
function sajuPlan(n) {
  const order = OHS.slice().sort((a, b) => saju.ohW[b] - saju.ohW[a] || OHS.indexOf(a) - OHS.indexOf(b));
  const rest = n - 1, tot = order.reduce((a, o) => a + saju.ohW[o], 0);
  // 최대 잔여법: 가중치 비율대로 나누고 남는 게임은 소수점이 큰 오행부터
  const share = order.map(o => ({ o, x: rest * saju.ohW[o] / tot })), cnt = {};
  share.forEach(v => cnt[v.o] = Math.floor(v.x));
  let left = rest - Object.values(cnt).reduce((a, b) => a + b, 0);
  share.slice().sort((a, b) => (b.x % 1) - (a.x % 1) || order.indexOf(a.o) - order.indexOf(b.o)).forEach(v => { if (left > 0) { cnt[v.o]++; left--; } });
  const plan = ["saju"], why = [];
  order.forEach(o => { for (let j = 0; j < cnt[o]; j++) plan.push(OH_STRATS[o][j % OH_STRATS[o].length]);
    if (cnt[o]) why.push(`<b class="o-${o}">${o}</b>(${OH_MEAN[o]}, 가중치 ${saju.ohW[o]}) ${cnt[o]}게임`); });
  console.assert(plan.length === n, "배분 개수 오류");
  return { plan: plan.slice(0, n), why };
}
function applySajuPlan() {
  if (!saju) { $("planNote").innerHTML = `<span class="warn" style="display:block">사주 맞춤 배분은 아래 '내 정보 입력'에 사주를 먼저 저장해야 합니다.</span>`; $("allStrat").value = ""; $("sjY").focus(); return false; }
  const { plan, why } = sajuPlan(+$("gameCount").value);
  choice = plan; renderRows(); $("allStrat").value = "__saju";
  $("planNote").innerHTML = `🔮 ${saju.name ? esc(saju.name) + "님" : "내"} 사주에서 채워야 할 기운 순서대로 나눴습니다: 사주 오행형 1게임`
    + (why.length ? " · " + why.join(" · ") : "") + `. 명리 해석상 어울리는 전략일 뿐, 1등 확률은 모든 전략이 같습니다.`;
  return true;
}

// ---------- 이번 주 화제의 전략 TOP3 (재미용 큐레이션 — 확률이 높은 전략을 고르는 게 아님) ----------
function recent50(k) { // 최근 50회 성적: 백테스트 회차별 기록(g)에서 계산, 캐시로 불러왔으면 저장해 둔 rc
  const r = BT[k]; if (!r) return null;
  if (r.rc) return r.rc;
  if (!r.g) return null;
  let hit = 0, h3 = 0, n = 0;
  for (let i = Math.max(0, N - 50) * 5; i < N * 5; i++) { const h = r.g[i]; if (h < 0) continue; n++; hit += h; h3 += h >= 3; }
  return n ? { hit, h3, n } : null;
}
function top3Plan(n) {
  // 세 기준(과거 성적 · 최근 50회 · 이번 주 기운)을 1→2→3→1… 순서로 돌며 각 기준의 다음 순위를 뽑음 (이미 뽑힌 전략은 건너뜀)
  const rk = btRanking(); if (!rk.length) return null; // 백테스트 계산 전
  const lists = [
    rk.map((r, j) => ({ k: r.k, why: `과거 성적 ${j + 1}위 ${STRATS[r.k][0]}(3개+ ${(r.r3 * 100).toFixed(2)}%)` })),
    rk.map(r => ({ k: r.k, s: recent50(r.k) })).filter(r => r.s).sort((a, b) => b.s.hit / b.s.n - a.s.hit / a.s.n || b.s.h3 - a.s.h3)
      .map((r, j) => ({ k: r.k, why: `최근 50회 ${j + 1}위 ${STRATS[r.k][0]}(평균 ${(r.s.hit / r.s.n).toFixed(2)}개 일치)` })),
    [],
  ];
  const m = manse(); // 이번 추첨 시각에 강한 오행 순서대로, 그 오행에 어울리는 전략 (사주 맞춤 배분과 같은 짝)
  if (m) OHS.slice().sort((a, b) => m.cnt[b] - m.cnt[a] || OHS.indexOf(a) - OHS.indexOf(b)).forEach((o, j) =>
    OH_STRATS[o].forEach(k => { if ((saju || !PROFILE.includes(k)) && (k !== "deep" || dl))
      lists[2].push({ k, why: `이번 주 기운 ${j + 1}순위 ${STRATS[k][0]}(제${NEXT}회 추첨 시각 <b class="o-${o}">${o}</b>·${OH_MEAN[o]} 기운 ${m.cnt[o]}개)` }); }));
  else lists[2].push({ k: "random", why: `무작위 혼합형(인터넷 연결이 없어 이번 주 기운 대신)` }); // 만세력을 못 불러와도 돌릴 수 있는 전략은 다 쓰게
  const pick = [], ptr = [0, 0, 0];
  for (let g = 0; pick.length < n && g < n * 3; g++) { // 한 기준이 바닥나면 다음 기준으로
    const c = g % 3, L = lists[c];
    while (ptr[c] < L.length && pick.some(p => p.k === L[ptr[c]].k)) ptr[c]++;
    if (ptr[c] < L.length) pick.push(L[ptr[c]++]);
  }
  return pick;
}
function applyTop3() {
  const n = +$("gameCount").value, p = top3Plan(n);
  if (!p) { $("planNote").innerHTML = `<span class="warn" style="display:block">백테스트를 계산하는 중입니다. 잠시 후 다시 골라 주세요.</span>`; $("allStrat").value = ""; return false; }
  choice = Array.from({ length: n }, (_, i) => p[i] ? p[i].k : "__none"); renderRows(); $("allStrat").value = "__top3";
  $("planNote").innerHTML = `🏆 이번 주 화제의 전략 TOP3 — ` + p.map((x, i) => `<b>${i + 1}게임</b> ${x.why}`).join(" · ")
    + (p.length < n ? ` · ${p.length + 1}게임부터는 고를 전략이 없어 비워 둡니다` : "")
    + `. 세 기준을 번갈아 1위부터 고른 <b>재미용 추천</b>이며, 어떤 전략이든 1등 확률은 똑같습니다. 과거 성적이 좋은 전략을 고르는 방식 자체도 백테스트에서 무작위보다 낫지 않았습니다.`;
  return true;
}

let choice = SKEYS.slice(0, 5), current = [];
// 고정수·제외수(2026-12-22): 전략이 뽑은 번호에서 제외수를 빼고 고정수를 넣음. 백테스트에는 영향 없음(generate에서만 씀)
const FIX_MAX = 4, BAN_MAX = 20, fixed = new Set(), banned = new Set();
function withFix(fn, R, i, fx = fixed, bn = banned) {
  if (!fx.size && !bn.size) return fn(R, undefined, i);
  const s = [...fx];
  for (let t = 0; t < 40 && s.length < 6; t++) for (const x of shuffle(fn(R, undefined, i), R)) if (s.length < 6 && !bn.has(x) && !s.includes(x)) s.push(x);
  return s.sort((a, b) => a - b);
}
function fixPossible(fx = fixed, bn = banned) { // 고정수·제외수로 제외 규칙을 지키는 조합이 나올 수 있는지 미리 확인
  const R = rng(1); for (let t = 0; t < 3000; t++) if (okShape(withFix(pick6, R, 0, fx, bn))) return true;
  return false;
}
function renderFix() {
  $("fixGrid").innerHTML = NUMS.map(k => { const f = fixed.has(k), b = banned.has(k);
    return `<button type="button" data-k="${k}" class="${f ? ballCls(k) : b ? "ban" : ""}" aria-label="${k}번 ${f ? "고정" : b ? "제외" : "선택 안 함"}">${k}</button>`; }).join("");
  const L = s => [...s].sort((a, b) => a - b).join(", ");
  $("fixSum").textContent = fixed.size || banned.size ? [fixed.size ? `고정 ${L(fixed)}` : "", banned.size ? `제외 ${L(banned)}` : ""].filter(Boolean).join(" · ") : "선택 안 함";
}
$("fixGrid").onclick = e => { // 누를 때마다 고정 → 제외 → 해제 (고정이 다 찼으면 바로 제외)
  const k = +(e.target.dataset.k || 0); if (!k) return;
  if (fixed.has(k)) { fixed.delete(k); if (banned.size < BAN_MAX) banned.add(k); }
  else if (banned.has(k)) banned.delete(k);
  else if (fixed.size < FIX_MAX) fixed.add(k);
  else if (banned.size < BAN_MAX) banned.add(k);
  renderFix(); $("fixGrid").querySelector(`[data-k="${k}"]`).focus();
};
$("fixClear").onclick = () => { fixed.clear(); banned.clear(); renderFix(); };
renderFix();
function renderRows() {
  const n = +$("gameCount").value;
  while (choice.length < n) choice.push(SKEYS[choice.length % 5]);
  choice.length = n; current = [];
  $("copy").disabled = $("share").disabled = $("bought").disabled = true;
  $("sets").innerHTML = choice.map((k, i) => `<div class="set"><span class="idx">${i + 1}게임</span>
    <select data-i="${i}" aria-label="${i + 1}게임 전략">${k === "__none" ? '<option value="__none" selected disabled>— 배정할 전략 없음 —</option>' : ""}${optHtml(k)}</select>
    <div class="balls" id="res${i}" style="grid-column:2"></div><div class="why" id="why${i}"></div></div>`).join("");
  $("sets").querySelectorAll("select").forEach(el => el.onchange = () => { choice[+el.dataset.i] = el.value; $("allStrat").value = ""; $("planNote").innerHTML = ""; runFocusSim(); });
  try { runFocusSim(); } catch {} // 첫 그리기 때는 아래 변수(focusSimRes)가 아직 준비 전이라 건너뜀
}
$("gameCount").onchange = () => {
  const v = $("allStrat").value;
  if (v === "__saju") applySajuPlan();
  else if (v === "__top3") applyTop3();
  else if (v) { choice = Array(+$("gameCount").value).fill(v); renderRows(); $("allStrat").value = v; } // 전체 전략을 고른 상태면 늘어난 게임도 같은 전략
  else renderRows();
};
$("allStrat").onchange = () => {
  const v = $("allStrat").value; $("planNote").innerHTML = "";
  if (v === "__saju") applySajuPlan();
  else if (v === "__top3") { $("gameCount").value = "3"; applyTop3(); } // TOP3는 3게임부터 (늘리면 돌아가며 배정)
  else if (v) { choice = choice.map(() => v); renderRows(); $("allStrat").value = v; }
};
renderRows();

// 백테스트 3+ 비율 상위 5개 전략 (무작위 기준·자기 자신 제외, 딥러닝은 3+ 기록이 있을 때만)
function btRanking() {
  const c = Object.keys(BT).filter(k => !["random", "btop"].includes(k) && BT[k] && BT[k].n
      && (window.Solar || !["manse", "celeb", ...PROFILE].includes(k)) && (saju || !PROFILE.includes(k)) && (k !== "deep" || dl)) // 지금 못 돌리는 전략(인터넷 끊김·내 정보 없음)은 순위에서 빼서 게임이 비지 않게
    .map(k => ({ k, r3: BT[k].h3 / BT[k].n, mean: BT[k].hit / BT[k].n }));
  if (!BT.deep && dl && dl.h3 != null) c.push({ k: "deep", r3: dl.h3 / dl.n, mean: dl.hit / dl.n, recent: true });
  return c.sort((a, b) => b.r3 - a.r3 || b.mean - a.mean).slice(0, 10); // 게임 수(최대 10)만큼 1~10위
}
// 모아서 뽑기(2026-12-13 사용자 요청): 게임별 전략 목록의 '🎯 모아서 뽑기'(__focus). 다른 게임과 상관없이 무작위 '묶음'(모아서 뽑기 게임 수에 따라 10~15개)을
// 만들고 모아서 뽑기 게임들은 모두 그 안에서 6개를 고름(사용자 요청으로 다른 게임 번호는 재료로 안 씀). 제외 규칙(okShape)은 그대로, 다른 게임과는 4개까지만 겹침.
// 한 줄의 1등 확률은 바뀌지 않음 — 당첨번호가 묶음 안에 들면 한 줄에 몰려 맞고, 아니면 함께 빗나감
const focusSize = g => Math.min(15, Math.max(10, 7 + g));
function focusPool(base, g, R, c = LIVE, ban = new Set()) { // 다른 게임 번호 순서대로 모으고, 모자라면 무작위 게임으로 채움
  const K = focusSize(g), pool = [], add = s => { for (const x of s) if (pool.length < K && !pool.includes(x) && !ban.has(x)) pool.push(x); };
  base.forEach(add);
  for (let t = 0; pool.length < K && t < 100; t++) { let s, n = 0; do s = pick6(R); while (++n < 500 && !okShape(s, c)); add(s); }
  return pool.sort((a, b) => a - b);
}
function focusPick(pool, keep0, used, R, c = LIVE, must = []) { // 묶음 안에서 6개 (keep0: 살리고 싶은 번호, must: 꼭 넣을 고정수)
  const lim = Math.max(4, 2 + must.length);
  for (let t = 0; t < 3000; t++) {
    const keep = must.concat(shuffle(keep0, R).slice(0, t < 30 ? keep0.length : Math.floor(R() * (keep0.length + 1))));
    const s = keep.concat(shuffle(pool.filter(x => !keep.includes(x)), R).slice(0, 6 - keep.length)).sort((a, b) => a - b);
    if (okShape(s, c) && used.every(p => p.filter(x => s.includes(x)).length <= lim && p.join() !== s.join())) return s;
  }
  return null; // 규칙에 맞는 조합을 못 찾음(거의 없음)
}
function focusGames(list, R, c = LIVE) { // 모의 실험용: 모든 게임을 모아서 뽑기로 (원래 번호 중 묶음에 든 것 우선)
  const pool = focusPool(list, list.length, R, c), games = [];
  for (const o of list) games.push(focusPick(pool, o.filter(x => pool.includes(x)), games, R, c) || o.slice());
  return { pool, games };
}
// 모아서 뽑기 모의 실험: 무작위 5게임을 '넓게 퍼뜨리기(기본)'와 '모아서 뽑기'로 각각 만들어 지난 회차 결과에 맞춰 봄 (고정 난수 → 늘 같은 결과)
let focusSimRes = null;
function runFocusSim() {
  const box = $("focusBox"); box.hidden = !choice.includes("__focus");
  if (box.hidden || focusSimRes === "busy") return;
  if (focusSimRes) return showFocusSim();
  focusSimRes = "busy"; box.textContent = "지난 회차로 모의 실험 중…";
  const G = 5, mk = () => ({ rd: 0, lines: 0, hit: 0, l3: 0, b3: 0, b4: 0, all6: 0 }), acc = { s: mk(), f: mk() };
  const tally = (a, gs, win) => { const h = gs.map(s => s.filter(x => win.has(x)).length);
    a.rd++; a.lines += gs.length; a.hit += h.reduce((x, y) => x + y, 0); a.l3 += h.filter(x => x >= 3).length;
    a.b3 += Math.max(...h) >= 3; a.b4 += Math.max(...h) >= 4; a.all6 += [...win].every(x => gs.some(s => s.includes(x))); };
  let i = D.findIndex(d => d.no >= BT_START);
  const step = () => {
    for (const end = Math.min(N, i + 120); i < end; i++) {
      const R = rng(D[i].no * 7919 + 13), win = new Set(D[i].n), sp = [];
      for (let g = 0; g < G; g++) { let s, t = 0; do s = pick6(R); while (++t < 5000 && (!okShape(s) || sp.some(p => p.filter(x => s.includes(x)).length > 2))); sp.push(s); }
      tally(acc.s, sp, win); tally(acc.f, focusGames(sp, R).games, win);
    }
    if (i < N) setTimeout(step, 0); else { focusSimRes = acc; showFocusSim(); }
  };
  step();
}
function showFocusSim() {
  const { s, f } = focusSimRes, pc = (a, b) => (a / b * 100).toFixed(2) + "%", row = (t, a, b) => `<tr><td>${t}</td><td>${a}</td><td>${b}</td></tr>`;
  $("focusBox").innerHTML = `<details><summary>지난 회차로 두 방식 비교해 보기</summary>무작위 5게임을 두 방식으로 만들어 제${BT_START}회~제${LAST.no}회 ${s.rd.toLocaleString()}회 결과에 맞춰 봤습니다(제외 규칙은 지금 기준).
    <table class="rep"><tr><th>항목</th><th>5게임 모두 일반 전략</th><th>5게임 모두 모아서 뽑기</th></tr>`
    + row("한 줄 평균 일치", (s.hit / s.lines).toFixed(3) + "개", (f.hit / f.lines).toFixed(3) + "개")
    + row("3개 이상 맞은 줄", pc(s.l3, s.lines), pc(f.l3, f.lines))
    + row("5게임 중 한 줄이라도 3개+", pc(s.b3, s.rd), pc(f.b3, f.rd))
    + row("한 줄에 4개 이상 맞은 회차", s.b4 + "회", f.b4 + "회")
    + row("당첨번호 6개가 5게임 안에 다 있던 회차", s.all6 + "회", f.all6 + "회")
    + `</table>한 줄씩 보면 두 방식의 성적은 사실상 같습니다(줄마다 1등 확률이 똑같기 때문). 모아서 뽑기는 '여러 줄에 흩어져 맞는 일'이 줄고, 대신 맞을 땐 한 줄에 몰리고 빗나갈 땐 모든 줄이 함께 빗나갑니다.</details>`;
}
function generate() {
  if ((fixed.size || banned.size) && !fixPossible()) {
    current = []; renderSlip(); $("copy").disabled = $("share").disabled = $("bought").disabled = true; $("poolNote").innerHTML = "";
    choice.forEach((_, i) => { $("res" + i).innerHTML = ""; $("why" + i).innerHTML = i ? "" : "<b>고정수·제외수를 바꿔 주세요.</b> 지금 고른 번호로는 제외 규칙(연속 번호·구간 몰림 등)을 지키는 조합이 나오지 않습니다."; });
    return;
  }
  const lim = 2 + fixed.size; // 게임끼리 겹쳐도 되는 개수(고정수는 모든 게임에 들어가므로 그만큼 더)
  const seed = (Math.random() * 2 ** 31) | 0; current = [];
  const ranking = choice.includes("btop") ? btRanking() : [];
  let btIdx = 0;
  choice.forEach((k0, i) => {
    let k = k0, label = "";
    if (k0 === "__none") { $("res" + i).innerHTML = ""; $("why" + i).innerHTML = `<b>이번 주 화제의 전략</b> · ${i + 1}게임에 배정할 전략이 없습니다(지금 고를 수 있는 전략을 모두 썼어요).`; return; }
    if (k0 === "__focus") { current.push({ name: "🎯 모아서 뽑기", s: null, k: k0, i }); return; } // 다른 게임을 다 뽑은 뒤 아래에서(겹침 검사 때문에 순서만 뒤)
    if (k0 === "btop") {
      if (!ranking.length) { $("res" + i).innerHTML = ""; $("why" + i).innerHTML = "<b>백테스트형</b> · 백테스트를 계산 중입니다. 잠시 후 다시 누르세요."; return; }
      const j = btIdx++, r = ranking[j]; // N번째 백테스트형 게임 = N위 전략 (반복 없음)
      if (!r) { $("res" + i).innerHTML = ""; $("why" + i).innerHTML = `<b>백테스트형</b> · ${j + 1}위 전략이 없습니다. 지금 비교할 수 있는 전략은 ${ranking.length}개입니다${saju ? "" : " (내 정보를 저장하면 사주·별자리·점성술형이 후보에 추가됩니다)"}.`; return; }
      k = r.k;
      label = `백테스트형 · ${j + 1}위 ${STRATS[k][0]} (3+ ${(r.r3 * 100).toFixed(2)}%${r.recent ? ", 최근 100회" : ""})`;
    }
    const [name0, , fn] = STRATS[k], name = label || name0;
    if (k === "deep" && !dl) { $("res" + i).innerHTML = ""; $("why" + i).innerHTML = `<b>${name}</b> · 이번 회차 딥러닝 결과가 아직 없습니다. 잠시 후 다시 시도하세요.`; return; }
    const prof = PROFILE.includes(k);
    if (prof && !saju) {
      $("res" + i).innerHTML = ""; $("why" + i).innerHTML = `<b>${name}</b> · 아래 '내 정보 입력'을 먼저 저장하세요.`; return; }
    if (k === "manse" && !manse()) { $("res" + i).innerHTML = ""; $("why" + i).innerHTML = `<b>${name}</b> · 만세력 계산을 아직 준비하지 못했습니다. 잠시 후 다시 누르고, 계속 안 되면 인터넷 연결을 확인하세요.`; return; }
    if (k === "celeb" && !celebPlan()) { $("res" + i).innerHTML = ""; $("why" + i).innerHTML = `<b>${name}</b> · 유명인 사주 계산을 아직 준비하지 못했습니다. 잠시 후 다시 누르고, 계속 안 되면 인터넷 연결을 확인하세요.`; return; }
    const R = k === "quantum" ? cryptoR : rng(seed + i * 7919);
    let s, tries = 0;
    do s = withFix(fn, R, i); while (++tries < 5000 && (!okShape(s) || current.some(c => c.s && c.s.filter(x => s.includes(x)).length > lim)));
    if ((fixed.size || banned.size) && (!okShape(s) || current.some(c => c.s && c.s.join() === s.join()))) {
      $("res" + i).innerHTML = ""; $("why" + i).innerHTML = `<b>${name}</b> · 고정수·제외수에 맞는 새 조합을 찾지 못했습니다. 다시 누르거나 고른 번호를 줄여 주세요.`; return; }
    current.push({ name, s, k, i });
  });
  const fg = current.filter(c => c.k === "__focus");
  if (fg.length) {
    const R = rng(seed + 104729), used = current.filter(c => c.s).map(c => c.s), pool = focusPool([[...fixed]], fg.length, R, LIVE, banned); // 다른 게임 번호는 쓰지 않음(고정수만 먼저 넣음)
    for (const c of fg) { c.s = focusPick(pool.filter(x => !fixed.has(x)), [], used, R, LIVE, [...fixed]); if (c.s) used.push(c.s); }
    $("poolNote").innerHTML = `🎯 <b>모아서 뽑기 묶음</b> ${pool.length}개: ${pool.join(" ")} — 다른 게임과 상관없이 무작위로 만들고, ${fg.length > 1 ? `모아서 뽑기 ${fg.length}게임을 모두 이 안에서 골랐습니다.` : "이 안에서 골랐습니다(2게임 이상 고르면 한 줄에 몰리는 효과가 납니다)."} 한 줄의 1등 확률은 다른 전략과 같습니다.`;
  } else $("poolNote").innerHTML = "";
  current = current.filter(c => c.s || ($("res" + c.i).innerHTML = "", $("why" + c.i).innerHTML = "<b>🎯 모아서 뽑기</b> · 묶음 안에서 규칙에 맞는 조합을 찾지 못했습니다. 다시 눌러 주세요.", false));
  current.forEach(({ name, s, k, i }) => {
    const odd = s.filter(x => x % 2).length;
    $("res" + i).innerHTML = s.map(ball).join("");
    $("why" + i).innerHTML = `<b>${name}</b>${k === "__focus" ? " (묶음 안에서 고름)" : ""} · 합 ${s.reduce((a, b) => a + b, 0)} · 홀짝 ${odd}:${6 - odd}`
      + (fixed.size ? ` · 고정 ${s.filter(x => fixed.has(x)).join(", ")}` : "")
      + (k === "saju" ? ` · 오행 ${s.map(numOh).join("")}` : "")
      + (k === "astro" ? ` · 수비 ${s.map(dr).join("")}` : "")
      + (k === "zodiac" ? ` · 별자리 ${s.map(x => SIGNS[(x - 1) % 12][1]).join("")}` : "")
      + (k === "manse" ? ` · 추첨 시각 ${manse().pil.map(x => gzK(x) + x.name).join(" ")}` : "")
      + (k === "celeb" ? (() => { const p = celebPlan(), t = p.top[Math.min(i, p.top.length - 1)];
          return ` · ${drawDate.getMonth() + 1}/${drawDate.getDate()} 토요일 운세 ${Math.min(i, p.top.length - 1) + 1}위 ${t.name}(${t.r.grade}, 재물+${t.r.wealth}) 사주로 뽑음`; })() : "");
  });
  current = current.map(({ name, s }) => ({ name, s }));
  renderSlip();
  $("copy").disabled = !current.length;
  $("share").disabled = $("bought").disabled = !current.length;
  saveMine();
  if (choice.some(k => PROFILE.includes(k)) && !saju) $("sjY").focus();
  renderCelebRank();
}
// 유명인사주형이 쓰는 이번 주 운세 순위표 (추첨일 토요일 기준 1~10위)
function renderCelebRank() {
  const cp = celebPlan();
  if (!cp) return;
  $("celebRank").hidden = false;
  $("celebRankBody").innerHTML = cp.top.map((t, j) =>
    `${j + 1}위 <b>${esc(t.name)}</b> — ${t.r.grade} · 총+${t.r.g} · 재물+${t.r.wealth} · 행운지수 ${Math.min(97, Math.max(23, 62 + t.r.g * 5))}`).join("<br>")
    + `<br>점수는 SAJOO식 오늘의 운세 계산(총점+재물운)이며, 번호 추천 시 누르는 순간마다 이 순위대로 게임에 배정됩니다.`;
}
$("again").onclick = generate;
// 종이 용지와 같은 배열(가로 7칸)로 칠할 칸을 보여 줌. 용지 한 장은 A~E 5게임
function renderSlip() {
  $("slipBox").hidden = !current.length;
  $("slip").innerHTML = current.map(({ s }, i) => `<div class="slipG" role="img" aria-label="${i > 4 ? "둘째 장 " : ""}${"ABCDE"[i % 5]}게임: ${s.join(", ")}"><b>${"ABCDE"[i % 5]}${current.length > 5 ? ` <small>${i > 4 ? "둘째" : "첫째"} 장</small>` : ""}</b><div>${NUMS.map(x => `<i${s.includes(x) ? ' class="on"' : ""}>${x}</i>`).join("")}</div></div>`).join("");
}
const shareText = () => `로또 6/45 제${NEXT}회 분석 조합\n` + current.map((c, i) => `${i + 1}. ${c.s.join(" ")} (${c.name})`).join("\n");
function copyText(t) { // 클립보드 API가 막힌 환경을 위한 옛 방식 복사
  const ta = document.createElement("textarea");
  ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0";
  document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch {}
  ta.remove(); return ok;
}
async function copyNumbers(toast) {
  let ok = false;
  try { await navigator.clipboard.writeText(shareText()); ok = true; } catch {}
  if (!ok) ok = copyText(shareText());
  toast.textContent = ok ? "복사했어요" : "복사 실패 — 직접 선택해 복사하세요";
  setTimeout(() => toast.textContent = "", 2000);
}
$("copy").onclick = () => copyNumbers($("toast"));
// 카톡 공유: 기기 공유창(모바일에서 카톡 선택 가능)을 열고, 공유창이 없는 환경은 번호+주소를 복사로 대체
async function shareNumbers(toast) {
  const url = location.origin + location.pathname;
  if (navigator.share) {
    try { await navigator.share({ title: "로분소 로또 분석", text: shareText() + "\n(재미용 분석 조합 — 당첨 확률은 어떤 번호든 똑같아요)", url }); return; }
    catch (e) { if (e && e.name === "AbortError") return; } // 사용자가 공유창을 닫은 것
  }
  let ok = false;
  try { await navigator.clipboard.writeText(shareText() + "\n" + url); ok = true; } catch {}
  if (!ok) ok = copyText(shareText() + "\n" + url);
  toast.textContent = ok ? "이 기기엔 공유창이 없어 번호+주소를 복사했어요" : "복사 실패 — 직접 선택해 복사하세요";
  setTimeout(() => toast.textContent = "", 2500);
}
$("share").onclick = () => shareNumbers($("toast"));

// ---------- 내 번호 당첨 확인 ----------
// 붙여넣은 문구에서 게임을 읽음: 줄마다 1~45 서로 다른 숫자 6개. 줄 앞 '1.', 괄호 속 전략 이름, '제○회'는 무시하고, 숫자가 6개 미만인 줄(제목·주소)은 건너뜀
function parseGames(t) {
  const games = [], bad = [];
  t.split(/\r?\n/).forEach((line, i) => {
    const nums = (line.replace(/\(.*?\)/g, " ").replace(/제\s*\d+\s*회/g, " ").replace(/^\s*\d+\s*[.)]\s/, " ").match(/\d+/g) || []).map(Number);
    if (nums.length < 6) return;
    if (nums.length > 6 || nums.some(x => x < 1 || x > 45) || new Set(nums).size !== 6) bad.push(i + 1);
    else games.push(nums.sort((a, b) => a - b));
  });
  return { games, bad };
}
const prizeRank = (hit, bonus) => hit === 6 ? 1 : hit === 5 && bonus ? 2 : hit === 5 ? 3 : hit === 4 ? 4 : hit === 3 ? 5 : 0;
// 1인당 당첨금 (4·5등은 401회부터 5만·5천원 고정, 그 전은 회차마다 달랐음)
const prizeAmt = (d, r) => [0, d.a1, d.a2, d.a3, d.a4, d.a5][r] || 0;
// 당첨금 받을 기한·장소 (동행복권 당첨자 가이드·미지급당첨금 표, 2026-12-22 확인)
// 기한은 지급개시일(일요일)부터 1년인데 끝나는 날이 늘 일요일이거나 월요일이라 추첨일+366일(월요일)이 된다. 그날이 공휴일이면 더 늦춰질 수 있음
const payDue = d => new Date(Date.UTC(+d.ymd.slice(0, 4), +d.ymd.slice(4, 6) - 1, +d.ymd.slice(6) + 366));
const PAY_AT = [[1, "NH농협은행 본점(용지·신분증)"], [2, "NH농협은행 지점(용지·신분증)"], [3, "NH농협은행 지점(용지·신분증)"], [4, "로또 판매점(용지)"], [5, "로또 판매점(용지)"]];
function payNote(d, ranks) { // 당첨이 없으면 빈 글
  const at = PAY_AT.filter(([k]) => ranks.includes(k)); if (!at.length) return "";
  const t = payDue(d), left = Math.floor((t - 9 * 36e5 + 864e5 - Date.now()) / 864e5); // 한국 날짜 기준, 0 = 오늘이 마지막 날
  if (left < 0) return '<p class="note">⏰ 당첨금 받을 기한(1년)이 지났습니다.</p>';
  return `<p class="note">💰 <b>${t.getUTCFullYear()}년 ${t.getUTCMonth() + 1}월 ${t.getUTCDate()}일까지</b> 받으세요(${left <= 30 ? `<b>${left ? left + "일 남음" : "오늘까지"}</b>, ` : ""}마지막 날은 판매점에서 못 받을 수 있으니 미리). ${at.map(([k, w]) => `${k}등: ${w}`).join(" · ")}</p>`;
}
function showWinNo() {
  const d = D[+$("ckNo").value - 1];
  $("ckWin").innerHTML = d ? `${fmtDate(d.ymd)} 당첨번호 <span class="balls sm" style="display:inline-flex;vertical-align:middle">${d.n.map(ball).join("")}<span class="plus">+</span>${ball(d.b)}</span>` : "";
}
function checkWin() {
  const t = $("ckIn").value, m = t.match(/제\s*(\d+)\s*회/);
  if (m) $("ckNo").value = m[1];
  const no = +$("ckNo").value, d = D[no - 1];
  const err = msg => { $("ckErr").hidden = false; $("ckErr").textContent = msg; };
  $("ckErr").hidden = true; $("ckSum").innerHTML = $("ckOut").innerHTML = ""; showWinNo();
  if (!d) return err(no > N ? `제${no}회는 아직 추첨 전이거나 결과가 반영되지 않았어요. 토요일 추첨 뒤 자동 반영되면 확인할 수 있어요 (지금은 제${N}회까지).` : "회차를 1 이상 숫자로 적어 주세요.");
  const { games, bad } = parseGames(t);
  if (!games.length) return err(bad.length ? "1~45 사이의 서로 다른 숫자 6개로 된 줄이 없어요. 번호를 확인해 주세요." : "번호를 찾지 못했어요. 한 줄에 1~45 사이 숫자 6개씩 적어 주세요.");
  if (bad.length) err(`${bad.join(", ")}번째 줄은 1~45 사이의 서로 다른 숫자 6개가 아니라 빼고 확인했어요.`);
  const win = new Set(d.n), ranks = []; let best = 0, tot = 0;
  $("ckOut").innerHTML = games.map((g, i) => {
    const h = g.filter(x => win.has(x)).length, bon = g.includes(d.b), r = prizeRank(h, bon), amt = prizeAmt(d, r);
    tot += h; ranks.push(r); if (r && (!best || r < best)) best = r;
    return `<div class="set"><span class="idx">${i + 1}게임</span><div class="balls sm">${g.map(x => `<span class="ball ${ballCls(x)} ${win.has(x) ? "hitball" : "miss"}">${x}</span>`).join("")}</div>
      <div class="why">${r ? `<b>${r}등 당첨</b> · ${h}개 일치${r === 2 ? "+보너스" : ""} · 1인당 ${amt ? won(amt) : "금액 집계 중"}` : `낙첨 · ${h}개 일치${bon ? " (보너스 번호 포함 — 보너스는 5개 맞혔을 때만 2등으로 셈)" : ""}`}</div></div>`;
  }).join("");
  $("ckSum").innerHTML = `<div class="ckSum"><div><small>제${no}회 결과</small><b>${best ? best + "등 당첨" : "낙첨"}</b></div>
    <div><small>맞은 번호</small><b>${tot}개</b> / ${games.length}게임</div>
    <div><small>게임당 평균</small><b>${(tot / games.length).toFixed(1)}개</b><small>무작위 0.8개</small></div></div>${payNote(d, ranks)}`;
}
// 뽑은 번호는 이 기기에만 저장(최근 20번). '최근 뽑은 번호 불러오기'를 누를 때마다 하나씩 이전 것으로
const loadMine = () => { try { return JSON.parse(localStorage.getItem("lottoMine") || "[]"); } catch { return []; } };
function saveMine() {
  if (!current.length) return;
  try { localStorage.setItem("lottoMine", JSON.stringify([{ at: Date.now(), t: shareText() }, ...loadMine()].slice(0, 20))); } catch {}
  mineIdx = -1;
}
let mineIdx = -1;
$("ckMine").onclick = () => {
  const L = loadMine();
  if (!L.length) { $("ckMineNote").textContent = "이 기기에서 뽑은 번호가 아직 없어요. 위 '번호 뽑기'에서 번호를 받으면 자동 저장됩니다."; return; }
  mineIdx = (mineIdx + 1) % L.length;
  const e = L[mineIdx], dt = new Date(e.at);
  $("ckIn").value = e.t;
  $("ckMineNote").textContent = `${L.length}개 중 ${mineIdx + 1}번째 (${dt.getMonth() + 1}/${dt.getDate()} ${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}에 뽑음)${L.length > 1 ? " · 다시 누르면 이전 번호" : ""}`;
  checkWin();
};
$("ckGo").onclick = checkWin;
$("ckNo").value = N; $("ckNo").max = N; showWinNo();
$("ckNo").oninput = showWinNo;
$("ckIn").oninput = () => { $("ckErr").hidden = true; };

// ---------- 내 구매 기록 ----------
// 산 번호를 이 기기에만 저장(localStorage lottoBuy: [{no, at, g: [[6개]…]}])하고, 그 회차가 추첨되면 열 때마다 자동으로 등수를 계산
const BUY_MAX = 500; // 저장 공간 보호: 가장 오래된 것부터 지우지 않고 더 못 넣게 막음
const okGame = g => Array.isArray(g) && g.length === 6 && new Set(g).size === 6 && g.every(x => Number.isInteger(x) && x >= 1 && x <= 45);
const cleanBuy = L => Array.isArray(L) ? L.filter(e => e && Number.isInteger(e.no) && e.no >= 1 && Number.isFinite(e.at) && Array.isArray(e.g) && e.g.length && e.g.every(okGame)) : [];
const loadBuy = () => { try { return cleanBuy(JSON.parse(localStorage.getItem("lottoBuy") || "[]")); } catch { return []; } };
const putBuy = L => { try { localStorage.setItem("lottoBuy", JSON.stringify(L)); return true; } catch { return false; } };
function buyResult(e) { // 추첨 전이면 null
  const d = D[e.no - 1]; if (!d) return null;
  const r = e.g.map(g => prizeRank(g.filter(x => d.n.includes(x)).length, g.includes(d.b)));
  return { d, r, sum: r.reduce((a, k) => a + (k ? prizeAmt(d, k) : 0), 0), best: Math.min(...r.map(k => k || 9)) % 9, wait: r.some(k => k && !prizeAmt(d, k)) };
}
const buyCost = e => e.g.length * (e.no <= 87 ? 2000 : 1000);
const wonS = v => (v < 0 ? "-" : "") + won(Math.abs(v)); // 1억 이상은 "20.4억원"처럼 짧게
const keepBuy = () => navigator.storage?.persist?.().catch(() => {}); // 공간이 모자랄 때 브라우저가 기록을 알아서 지우지 않게 부탁(거절될 수도 있음)
const BUY_TIP = 5; // 백업하지 않은 기록이 이만큼 쌓이면 안내
const buySaved = () => { try { return +localStorage.getItem("lottoBuySaved") || 0; } catch { return 0; } };
const markSaved = () => { try { localStorage.setItem("lottoBuySaved", Date.now()); } catch {} };
function addBuy(no, games) { // 결과 문구를 돌려줌
  const L = loadBuy(), key = JSON.stringify(games);
  if (L.some(e => e.no === no && JSON.stringify(e.g) === key)) return "이미 기록한 번호예요";
  if (L.length >= BUY_MAX) return `기록이 가득 찼어요(${BUY_MAX}건). 오래된 기록을 지워 주세요`;
  if (!putBuy([{ no, at: Date.now(), g: games }, ...L])) return "저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요";
  keepBuy(); renderBuy(); return `제${no}회 ${games.length}게임을 기록했어요`;
}
// 추첨 끝난 기록 → 게임마다 맞은 개수(보너스 제외)와 월별(추첨일 기준) 금액
function buyStat(done) {
  const hit = Array(7).fill(0), mon = {};
  done.forEach(([e, r]) => {
    e.g.forEach(g => hit[g.filter(x => r.d.n.includes(x)).length]++);
    const y = r.d.ymd.slice(0, 6), m = mon[y] = mon[y] || { n: 0, cost: 0, got: 0 }; m.n += e.g.length; m.cost += buyCost(e); m.got += r.sum;
  });
  return { hit, mon };
}
function renderBuyStat(done, games) {
  $("buyStat").hidden = !games; if (!games) return;
  const { hit, mon } = buyStat(done), p = k => C(6, k) * C(39, 6 - k) / C(45, 6), sum = (a, f) => a.reduce((s, k) => s + f(k), 0);
  $("buyStatBody").innerHTML = `<h3>한 게임에 몇 개 맞았나</h3>
    <table class="rep"><tr><th>맞은 개수</th><th>내 게임</th><th>실제</th><th>이론</th></tr>${[["0개", [0]], ["1개", [1]], ["2개", [2]], ["3개", [3]], ["4개 이상", [4, 5, 6]]].map(([t, ks]) =>
      `<tr><td>${t}</td><td>${sum(ks, k => hit[k])}게임</td><td>${(sum(ks, k => hit[k]) / games * 100).toFixed(1)}%</td><td>${(sum(ks, p) * 100).toFixed(1)}%</td></tr>`).join("")}</table>
    <p class="note">게임당 평균 <b>${(hit.reduce((s, c, k) => s + c * k, 0) / games).toFixed(2)}개</b> 맞았습니다(이론 0.80개). ${games < 100 ? "아직 게임 수가 적어 이론과 많이 달라 보일 수 있습니다. " : ""}평균보다 높거나 낮아도 다음 당첨 확률은 달라지지 않습니다.</p>
    <h3>월별 쓴 돈</h3>
    <table class="rep"><tr><th>추첨한 달</th><th>게임</th><th>쓴 돈</th><th>당첨금</th></tr>${Object.keys(mon).sort().reverse().slice(0, 12).map(m =>
      `<tr><td>${m.slice(0, 4)}.${m.slice(4)}</td><td>${mon[m].n}</td><td>${wonS(mon[m].cost)}</td><td>${wonS(mon[m].got)}</td></tr>`).join("")}</table>
    <p class="note">당첨금은 세금 전입니다.${Object.keys(mon).length > 12 ? " 산 기록이 있는 최근 12개 달만 보여 줍니다." : ""}</p>`;
}
function renderBuy() {
  const L = loadBuy().sort((a, b) => b.no - a.no || b.at - a.at), done = L.map(e => [e, buyResult(e)]).filter(x => x[1]);
  const cost = done.reduce((s, [e]) => s + buyCost(e), 0), got = done.reduce((s, [, r]) => s + r.sum, 0), games = done.reduce((s, [e]) => s + e.g.length, 0), wins = done.reduce((s, [, r]) => s + r.r.filter(Boolean).length, 0);
  $("buySum").innerHTML = done.length ? `<div class="ckSum"><div><small>쓴 돈 (추첨 끝난 ${games}게임)</small><b>${wonS(cost)}</b></div><div><small>당첨금 (${wins}게임 당첨)</small><b>${wonS(got)}</b></div><div><small>결과 (세금 전)</small><b>${wonS(got - cost)}</b></div></div>` : "";
  renderBuyStat(done, games);
  $("buyList").innerHTML = L.length ? L.map(e => {
    const r = buyResult(e), win = r ? new Set(r.d.n) : null;
    return `<details class="buyItem"><summary><b>제${e.no}회</b> ${e.g.length}게임 · ${!r ? "추첨 전" : r.best ? `<b class="buyWin">${r.best}등 당첨</b> ${r.wait ? "(금액 집계 중)" : wonS(r.sum)}` : "낙첨"}</summary>
      ${e.g.map((g, i) => `<div class="buyRow"><span class="balls sm">${g.map(x => `<span class="ball ${ballCls(x)} ${win ? win.has(x) ? "hitball" : "miss" : ""}">${x}</span>`).join("")}</span><small>${r ? r.r[i] ? r.r[i] + "등" : g.filter(x => win.has(x)).length + "개" : ""}</small></div>`).join("")}
      ${r ? payNote(r.d, r.r) : ""}
      <button type="button" class="buyDel" data-no="${e.no}" data-at="${e.at}">이 기록 지우기</button></details>`;
  }).join("") : '<p class="note">아직 기록이 없습니다.</p>';
  const un = L.filter(e => e.at > buySaved()).length;
  $("buyTip").hidden = un < BUY_TIP; $("buyTip").textContent = `💾 아직 백업하지 않은 기록이 ${un}건 있어요. 아래 '기록 백업'에서 파일로 내보내 두면 휴대폰을 바꿔도 되살릴 수 있습니다.`;
  // 지난 회차 당첨번호 카드에 내가 산 번호 결과를 한 줄로
  const mine = done.filter(([e]) => e.no === LAST.no), all = mine.flatMap(([, r]) => r.r), hit = [1, 2, 3, 4, 5].filter(k => all.includes(k)).map(k => `${k}등 ${all.filter(x => x === k).length}게임`);
  $("buyLast").hidden = !mine.length;
  $("buyLast").innerHTML = mine.length ? `🎫 내가 산 제${LAST.no}회 ${all.length}게임: <b>${hit.length ? hit.join(", ") + " 당첨" : "낙첨"}</b> · <a href="#buyCard">기록 보기</a>` : "";
}
$("buyList").onclick = e => {
  const b = e.target.closest(".buyDel"); if (!b || !confirm(`제${b.dataset.no}회 기록을 지울까요? 되돌릴 수 없습니다.`)) return;
  putBuy(loadBuy().filter(x => !(x.no === +b.dataset.no && x.at === +b.dataset.at))); renderBuy();
};
const say = (el, t) => { el.textContent = t; setTimeout(() => { if (el.textContent === t) el.textContent = ""; }, 4000); };
$("bought").onclick = () => say($("toast"), addBuy(NEXT, current.map(c => c.s)));
$("buyNo").value = NEXT;
$("buyIn").oninput = () => { const m = $("buyIn").value.match(/제\s*(\d+)\s*회/); if (m) $("buyNo").value = m[1]; };
$("buyGo").onclick = () => {
  const { games, bad } = parseGames($("buyIn").value), no = +$("buyNo").value;
  if (!Number.isInteger(no) || no < 1 || no > NEXT) return say($("buyMsg"), `회차는 1~${NEXT} 사이로 적어 주세요`);
  if (!games.length || bad.length) return say($("buyMsg"), bad.length ? `${bad.join(", ")}번째 줄 번호를 확인해 주세요` : "한 줄에 1~45 사이 숫자 6개씩 적어 주세요");
  const m = addBuy(no, games); say($("buyMsg"), m); if (m.endsWith("기록했어요")) $("buyIn").value = ""; // 저장하지 못했으면 적은 번호를 남겨 둠
};
$("buySave").onclick = () => {
  const L = loadBuy(); if (!L.length) return say($("buyMsg2"), "내보낼 기록이 없어요");
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(L)], { type: "application/json" })); a.download = "로분소-구매기록.json"; a.click(); markSaved(); renderBuy();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
$("buyLoad").onclick = () => $("buyFile").click();
$("buyFile").onchange = async () => {
  const f = $("buyFile").files[0]; $("buyFile").value = ""; if (!f) return;
  let add; try { add = cleanBuy(JSON.parse(await f.text())); } catch { add = []; }
  const L = loadBuy(), k = e => e.no + JSON.stringify(e.g), seen = new Set(L.map(k)), fresh = add.filter(e => !seen.has(k(e)) && seen.add(k(e))).map(e => ({ no: e.no, at: e.at, g: e.g }));
  if (!add.length) return say($("buyMsg2"), "구매 기록 파일이 아니에요");
  if (L.length + fresh.length > BUY_MAX) return say($("buyMsg2"), `합치면 ${BUY_MAX}건을 넘어 불러오지 못했어요`);
  const ok = putBuy(L.concat(fresh)); if (ok) { keepBuy(); if (!L.length) markSaved(); } // 빈 곳에 불러왔으면 그 파일이 곧 백업
  say($("buyMsg2"), ok ? `${fresh.length}건을 불러왔어요` : "저장하지 못했어요"); renderBuy();
};
// 용지 QR(2026-12-22): 동행복권 주소의 v=회차 4자리 + (구분 글자 1개 + 번호 12자리)×게임 수 + 꼬리 숫자. 빈 게임은 0으로 채워질 수 있어 건너뜀
// 주소를 열지 않고 글자만 읽는다. 사진은 기기 안에서만 처리(서버로 안 보냄)
function parseTicketQR(t) {
  const m = /dhlottery\.co\.kr\/\S*[?&]v=(\d{4})((?:[a-z]\d{12})+)/i.exec(t || ""); if (!m) return null;
  const g = m[2].match(/[a-z]\d{12}/gi).map(b => b.slice(1)).filter(b => !/^0+$/.test(b)).map(b => b.match(/\d\d/g).map(Number).sort((a, b) => a - b));
  return +m[1] >= 1 && g.length && g.every(okGame) ? { no: +m[1], g } : null;
}
let jsqrP = null;
const loadJsQR = () => window.jsQR ? Promise.resolve() : jsqrP || (jsqrP = new Promise((ok, no) => { // 처음 쓸 때만 받음
  const s = document.createElement("script"); s.src = "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js"; s.crossOrigin = "anonymous"; s.referrerPolicy = "no-referrer";
  s.integrity = "sha384-b5Ya4Bq3qCyz39m2ISh+4DxjAIljdeFwK/BsXLuj9gugaNwAcj/ia15fxNZL9Nlx";
  s.onload = ok; s.onerror = () => { jsqrP = null; s.remove(); no(new Error("load")); }; document.head.append(s); }));
const QR_MS = 5000; // 사진 한 장에 쓰는 시간(ms). 넘으면 그만 찾음 — 느린 휴대폰에서 화면이 오래 멈추지 않게
async function readQR(file) { // 사진 → QR 글자(못 읽으면 null). 크기를 바꿔 가며, 그래도 안 되면 조각으로 나눠 다시 찾음
  const img = await createImageBitmap(file), W = img.width, H = img.height, cv = document.createElement("canvas"), cx = cv.getContext("2d", { willReadFrequently: true });
  const sharpen = (d, w, h) => { // 흐린 사진용: 주변 5×5 평균과의 차이를 1.5배 더함
    const g = new Uint8Array(w * h); for (let i = 0; i < g.length; i++) g[i] = d[i * 4 + 1];
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
      const i = y * w + x; let s = 0; for (let k = i - 2 * w; k <= i + 2 * w; k += w) s += g[k - 2] + g[k - 1] + g[k] + g[k + 1] + g[k + 2];
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = g[i] * 2.5 - s * .06;
    } };
  const scan = (x, y, w, h, max, sharp) => { const k = Math.min(1, max / Math.max(w, h)); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
    cx.imageSmoothingQuality = "high"; // 거칠게 줄이면 어두운 사진의 잡티가 남아 못 읽음(크기를 바꾸면 초기화돼 매번 지정)
    cx.drawImage(img, x, y, w, h, 0, 0, cv.width, cv.height); const d = cx.getImageData(0, 0, cv.width, cv.height); if (sharp) sharpen(d.data, cv.width, cv.height);
    const r = jsQR(d.data, cv.width, cv.height, { inversionAttempts: "dontInvert" }); return r && r.data; };
  try {
    if (window.BarcodeDetector) try { // 휴대폰에 내장된 읽기(주로 안드로이드)가 있으면 먼저. 없거나 못 읽으면 아래 jsQR로
      const r = await new BarcodeDetector({ formats: ["qr_code"] }).detect(img), t = r.map(x => x.rawValue).find(parseTicketQR); if (t) return t;
    } catch {}
    const all = [[0, 0, W, H]], part = [.5, .25, 0].flatMap(fy => [.25, 0, .5].map(fx => [W * fx, H * fy, W / 2, H / 2])), end = performance.now() + QR_MS;
    for (const [areas, max, sharp] of [[all, 900], [all, 1600], [all, 500, 1], [all, 700, 1], [all, 1050], [part, 500, 1], [part, 700, 1], [part, 1200]]) for (const a of areas) {
      if (performance.now() > end) return null;
      const r = scan(...a, max, sharp); if (r) return r; await new Promise(f => setTimeout(f, 0));
    }
    return null;
  } finally { img.close(); }
}
$("qrGo").onclick = () => $("qrFile").click();
$("qrFile").onchange = async () => {
  const fs = [...$("qrFile").files]; $("qrFile").value = ""; if (!fs.length) return;
  const out = [], msg = $("qrMsg"); $("qrGo").disabled = true; msg.textContent = "QR을 찾는 중…";
  try { await loadJsQR(); } catch { msg.textContent = "QR 읽기 파일을 받지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."; $("qrGo").disabled = false; return; }
  for (const [i, f] of fs.entries()) {
    const head = fs.length > 1 ? `${i + 1}번째 사진: ` : "";
    try { const t = await readQR(f), q = parseTicketQR(t);
      out.push(head + (!t ? "QR을 찾지 못했어요. QR이 크고 또렷하게 나오도록 가까이서 다시 찍어 주세요" : !q ? "로또 6/45 용지의 QR이 아니에요" : q.no > NEXT ? "회차를 확인할 수 없는 용지예요" : addBuy(q.no, q.g)));
    } catch { out.push(head + "사진을 열지 못했어요"); }
  }
  msg.textContent = out.join(" · "); $("qrGo").disabled = false;
};
renderBuy();
addEventListener("storage", e => { if (e.key === "lottoBuy") renderBuy(); }); // 다른 창(분석 도구)에서 기록했을 때

// 사주 입력 폼
$("sjH").innerHTML += Array.from({ length: 24 }, (_, h) => `<option value="${h}">${String(h).padStart(2, "0")}시</option>`).join("");
$("sjMi").innerHTML = Array.from({ length: 60 }, (_, m) => `<option value="${m}">${String(m).padStart(2, "0")}분</option>`).join("");
const readForm = () => ({ name: $("sjName").value.trim(), cal: document.querySelector("input[name=cal]:checked").value,
  leap: $("sjLeap").checked, y: +$("sjY").value, m: +$("sjM").value, d: +$("sjD").value, h: $("sjH").value, mi: $("sjMi").value });
function applyProfile(p, save) {
  try { saju = calcSaju(p); saju.west = calcWest(saju.solar); renderSaju(); $("sjMsg").textContent = save ? "저장했어요" : "";
    if (window.btReady) { renderBT(); backtestProfile(); } // 백테스트 준비 전(페이지 로딩 중)에는 건너뜀
    if (save) try { localStorage.setItem("lottoSaju", JSON.stringify(p)); } catch {} }
  catch (e) { saju = null; renderSaju(); $("sjMsg").textContent = e.message; }
}
const lunarWait = async () => { if (!window.Solar) $("sjMsg").textContent = "사주 계산 준비 중…"; await LUNAR; };
$("sajuForm").onsubmit = async e => { e.preventDefault(); await lunarWait(); applyProfile(readForm(), true); markChip(); };
function fillForm(p) {
  $("sjName").value = p.name || ""; document.querySelector(`input[name=cal][value=${p.cal === "lunar" ? "lunar" : "solar"}]`).checked = true;
  $("sjLeap").checked = !!p.leap; $("sjY").value = p.y; $("sjM").value = p.m; $("sjD").value = p.d; $("sjH").value = p.h ?? ""; $("sjMi").value = p.mi ?? "0";
}
try { const p = JSON.parse(localStorage.getItem("lottoSaju") || "null"); if (p) { fillForm(p); LUNAR.then(() => { if (!saju) applyProfile(p, false); }); } } catch {} // 기다리는 사이 다른 사람을 골랐으면 그대로 둠

// 유명인·내 목록: 누르면 폼에 채우고 바로 저장 (기존 입력 방식은 그대로)
const RICH = window.LOTTO_RICH && (window.LOTTO_RICH.ver === undefined || window.LOTTO_RICH.ver === 1)
  && window.LOTTO_RICH.list && window.LOTTO_RICH.list.length === 10
  ? window.LOTTO_RICH.list.map(x => ["세계 부자 TOP10", `${x.rank}. ${x.name}`, x.y, x.m, x.d, `$${x.worth}B`]) : null;
const CELEBS = [ // [분류, 이름, 양력 년, 월, 일, (재산)] — 공개된 생년월일
  ["정치", "이재명", 1963, 12, 8],
  ["기업인", "이재용", 1968, 6, 23], ["기업인", "최태원 (SK)", 1960, 12, 3],
  ["글로벌", "도널드 트럼프", 1946, 6, 14], ["글로벌", "일론 머스크", 1971, 6, 28], ["글로벌", "버락 오바마", 1961, 8, 4],
  ["글로벌", "빌 게이츠", 1955, 10, 28], ["글로벌", "스티브 잡스", 1955, 2, 24],
  ["방송인(연예인)", "유재석", 1972, 8, 14], ["방송인(연예인)", "김선태 (충주맨)", 1987, 3, 12], ["방송인(연예인)", "비 (정지훈)", 1982, 6, 25],
  // 세계 부자 TOP10: 포브스 실시간 순위(rich.js, 매일 자동 갱신). 없으면 2026 연간 순위(2026.3.1)
  ...(RICH || [
  ["세계 부자 TOP10", "1. 일론 머스크", 1971, 6, 28], ["세계 부자 TOP10", "2. 래리 페이지", 1973, 3, 26], ["세계 부자 TOP10", "3. 세르게이 브린", 1973, 8, 21],
  ["세계 부자 TOP10", "4. 제프 베이조스", 1964, 1, 12], ["세계 부자 TOP10", "5. 마크 저커버그", 1984, 5, 14], ["세계 부자 TOP10", "6. 래리 엘리슨", 1944, 8, 17],
  ["세계 부자 TOP10", "7. 베르나르 아르노", 1949, 3, 5], ["세계 부자 TOP10", "8. 젠슨 황", 1963, 2, 17], ["세계 부자 TOP10", "9. 워런 버핏", 1930, 8, 30],
  ["세계 부자 TOP10", "10. 아만시오 오르테가", 1936, 3, 28],
  ]),
  ["K-pop", "BTS RM (김남준)", 1994, 9, 12], ["K-pop", "BTS 진 (김석진)", 1992, 12, 4], ["K-pop", "BTS 슈가 (민윤기)", 1993, 3, 9],
  ["K-pop", "BTS 제이홉 (정호석)", 1994, 2, 18], ["K-pop", "BTS 지민 (박지민)", 1995, 10, 13], ["K-pop", "BTS 뷔 (김태형)", 1995, 12, 30],
  ["K-pop", "BTS 정국 (전정국)", 1997, 9, 1], ["K-pop", "BLACKPINK 지수", 1995, 1, 3], ["K-pop", "BLACKPINK 제니", 1996, 1, 16],
  ["K-pop", "아이유 (이지은)", 1993, 5, 16], ["K-pop", "임영웅", 1991, 6, 16], ["K-pop", "차은우 (이동민)", 1997, 3, 30], ["K-pop", "장원영", 2004, 8, 31],
  // 스포츠: 손흥민·김연아·메시·호날두 + 2026 KBO 연봉 상위 5명(외국인 제외, 2026.3 KBO 발표)
  ["스포츠", "손흥민", 1992, 7, 8], ["스포츠", "김연아", 1990, 9, 5], ["스포츠", "리오넬 메시", 1987, 6, 24], ["스포츠", "크리스티아누 호날두", 1985, 2, 5],
  ["스포츠", "양의지 (두산·연봉 1위)", 1987, 6, 5], ["스포츠", "고영표 (KT·2위)", 1991, 9, 16], ["스포츠", "최정 (SSG·3위)", 1987, 2, 28],
  ["스포츠", "류현진 (한화·공동 4위)", 1987, 3, 25], ["스포츠", "추신수", 1982, 7, 13],
  ["스포츠", "오타니 쇼헤이", 1994, 7, 5], ["스포츠", "카일 터커", 1997, 1, 17], ["스포츠", "후안 소토", 1998, 10, 25],
  // 배우: 부동산 자산 추정 상위 5명(2020 KBS2 연중라이브 순위, 2026.4 아주경제 재인용) 중 배우 + 기존
  ["배우", "김태희", 1980, 3, 29], ["배우", "권상우", 1976, 8, 5], ["배우", "전지현 (왕지현)", 1981, 10, 30],
  ["배우", "송승헌", 1976, 10, 5], ["배우", "장근석", 1987, 8, 4], ["배우", "송혜교", 1981, 11, 22],
];
const CELEB_CATS = ["정치", "기업인", "세계 부자 TOP10", "글로벌", "방송인(연예인)", "K-pop", "스포츠", "배우"];
console.assert(CELEBS.every(c => CELEB_CATS.includes(c[0])), "유명인 분류 누락");
const toP = c => ({ name: c[1], cal: "solar", leap: false, y: c[2], m: c[3], d: c[4], h: "", mi: "0" });
const sameP = (a, b) => a && b && a.name === b.name && a.cal === b.cal && +a.y === +b.y && +a.m === +b.m && +a.d === +b.d && String(a.h) === String(b.h);
let myList = [];
try { myList = JSON.parse(localStorage.getItem("lottoSajuList") || "[]"); } catch {}
const saveList = () => { try { localStorage.setItem("lottoSajuList", JSON.stringify(myList)); } catch {} };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
async function pickPreset(p) { fillForm(p); await lunarWait(); applyProfile(p, true); markChip(); showQuick(p); }
// 이름을 누른 바로 아래에서 게임 수만 고르고 [받기] → 사주 맞춤 배분 + 번호 뽑기 + 결과 표시
function showQuick(p) {
  const q = $("celebQuick");
  if (!saju) { q.hidden = true; return; }
  q.hidden = false;
  q.innerHTML = `<b>${esc(p.name || "이 사람")} 사주로 번호 받기</b>
    <div class="row" style="margin-top:8px"><select id="cqN" aria-label="게임 수">${Array.from({ length: 10 }, (_, i) =>
      `<option value="${i + 1}"${i + 1 === +$("gameCount").value ? " selected" : ""}>${i + 1}게임</option>`).join("")}</select>
    <button class="primary" id="cqGo">받기</button></div><div id="cqOut"></div>`;
  $("cqGo").onclick = () => {
    $("gameCount").value = $("cqN").value;
    if (!applySajuPlan()) return;
    generate();
    $("cqOut").innerHTML = current.map((c, i) => `<div class="balls">${c.s.map(ball).join("")}</div><div class="note" style="margin:0 0 4px">${i + 1}게임 · ${c.name}</div>`).join("")
      + `<button id="cqCopy">번호 복사</button> <button id="cqShare">카톡 공유</button> <span class="toast" id="cqToast"></span>`;
    $("cqCopy").onclick = () => copyNumbers($("cqToast"));
    $("cqShare").onclick = () => shareNumbers($("cqToast"));
  };
  q.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// 맨 위 빠른 시작 버튼
$("qRandom").onclick = () => { generate(); $("sets").scrollIntoView({ behavior: "smooth", block: "start" }); };
$("qTicket").onclick = () => { $("buyCard").scrollIntoView({ block: "start" }); $("qrFile").click(); };
// 다른 페이지의 '사용 설명서' 링크(#guide)로 들어오면 펼쳐서 보여 줌
const openGuide = () => { if (location.hash === "#guide") { $("guide").open = true; $("guide").scrollIntoView(); } };
addEventListener("hashchange", openGuide); openGuide();
$("qCeleb").onclick = () => { const c = $("celebs"); c.scrollIntoView({ behavior: "smooth", block: "center" }); c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); };

// 그림 사용법: 옆으로 밀어 넘기는 슬라이드
const slides = $("slides"), nSlides = slides.children.length;
$("picsGo").innerHTML = [...slides.children].map((s, i) => `<option value="${i}">${i + 1}/${nSlides} ${s.querySelector(".step").textContent}</option>`).join("");
const curSlide = () => Math.round(slides.scrollLeft / slides.clientWidth);
const goSlide = i => { slides.scrollTo({ left: Math.max(0, Math.min(nSlides - 1, i)) * slides.clientWidth, behavior: "smooth" }); setTimeout(syncDots, 450); };
function syncDots() {
  const i = curSlide();
  $("picsGo").value = i;
  $("picsPrev").disabled = i === 0;
  $("picsNext").textContent = i === nSlides - 1 ? "닫기" : "다음 ▶";
}
slides.addEventListener("scroll", syncDots);
$("picsPrev").onclick = () => goSlide(curSlide() - 1);
$("picsNext").onclick = () => curSlide() === nSlides - 1 ? $("pics").close() : goSlide(curSlide() + 1);
$("picsGo").onchange = () => { slides.scrollLeft = $("picsGo").value * slides.clientWidth; };
$("picsClose").onclick = () => $("pics").close();
$("qPics").onclick = () => { $("pics").showModal(); slides.scrollLeft = 0; syncDots(); };
function markChip() {
  const cur = readForm();
  document.querySelectorAll(".presets .chip").forEach(el => el.classList.toggle("on", sameP(JSON.parse(el.dataset.p), cur)));
}
function renderPresets() {
  const catTitle = cat => cat !== "세계 부자 TOP10" ? cat
    : `${cat} <small>· 포브스 ${RICH ? `실시간 ${window.LOTTO_RICH.date} 기준` : "2026 연간 순위"}</small>`;
  $("celebs").innerHTML = CELEB_CATS.map(cat => `<div class="catRow"><span class="cat">${catTitle(cat)}</span>`
    + CELEBS.filter(c => c[0] === cat).map(c => `<button type="button" class="chip" data-p='${esc(JSON.stringify(toP(c)))}'>
    ${c[1]} <small>${c[5] ? c[5] + " · " : ""}${c[2]}.${c[3]}.${c[4]}</small></button>`).join("") + "</div>").join("");
  $("myList").innerHTML = myList.length ? myList.map((p, i) => `<span class="chipWrap"><button type="button" class="chip" data-p='${esc(JSON.stringify(p))}'>
    ${esc(p.name || "이름 없음")} <small>${p.cal === "lunar" ? "음" : ""}${p.y}.${p.m}.${p.d}${p.h !== "" ? ` ${p.h}시` : ""}</small></button>
    <button type="button" class="del" data-i="${i}" aria-label="${esc(p.name || "이름 없음")} 삭제">×</button></span>`).join("")
    : `<span class="note">아직 없습니다.</span>`;
  document.querySelectorAll(".presets .chip").forEach(el => el.onclick = () => pickPreset(JSON.parse(el.dataset.p)));
  document.querySelectorAll("#myList .del").forEach(el => el.onclick = () => { myList.splice(+el.dataset.i, 1); saveList(); renderPresets(); });
  markChip();
}
$("addMine").onclick = async () => {
  await lunarWait();
  const p = readForm();
  if (!p.y || !p.m || !p.d) { $("sjMsg").textContent = "생년월일을 먼저 입력하세요."; return; }
  if (!p.name) { $("sjMsg").textContent = "목록에 넣으려면 이름을 입력하세요."; $("sjName").focus(); return; }
  try { calcSaju(p); } catch (e) { $("sjMsg").textContent = e.message; return; }
  myList = myList.filter(x => x.name !== p.name).concat(p); saveList(); renderPresets();
  $("sjMsg").textContent = `'${p.name}'을(를) 목록에 추가했어요`;
};
renderPresets();

// 내 목록 백업·복원: 브라우저 초기화·기기 바꾸기에 대비해 파일로 내보내고 다시 불러온다
$("backupMine").onclick = () => {
  const data = { type: "robunso-saju-list", saved: new Date().toISOString().slice(0, 10), list: myList };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: "application/json" }));
  a.download = `로분소-사주목록-${data.saved}.json`;
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); // 바로 지우면 일부 브라우저(아이폰 사파리 등)에서 내려받기가 안 됨
  $("sjMsg").textContent = "목록 파일을 내려받았어요 — 잘 보관해 두세요";
};
$("importMine").onclick = () => $("restoreMine").click();
$("restoreMine").onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = async () => { await lunarWait();
    try {
      const d = JSON.parse(r.result), items = Array.isArray(d) ? d : d.list;
      if (!Array.isArray(items)) throw new Error("로분소 목록 파일이 아닙니다");
      const key = q => (q.name || "") + "|" + q.y + "|" + q.m + "|" + q.d;
      let added = 0, skipped = 0;
      for (const p of items) {
        if (!p || !p.y || !p.m || !p.d) { skipped++; continue; }
        const q = { name: String(p.name || "").slice(0, 20), cal: p.cal === "lunar" ? "lunar" : "solar", leap: !!p.leap, y: +p.y, m: +p.m, d: +p.d, h: p.h ?? "", mi: p.mi ?? "0" };
        try { calcSaju(q); } catch { skipped++; continue; } // 존재하지 않는 날짜 등은 그 항목만 건너뜀
        if (!(q.y >= 1900 && q.y <= 2100)) { skipped++; continue; }
        if (myList.some(x => key(x) === key(q))) { skipped++; continue; }
        myList.push(q); added++;
      }
      saveList(); renderPresets();
      $("sjMsg").textContent = added ? `${added}명을 목록에 불러왔어요${skipped ? ` (건너뜀 ${skipped}명 — 날짜 오류·중복)` : ""}`
        : skipped ? `새로 추가된 사람이 없어요 (날짜 오류·중복 ${skipped}명)` : "새로 추가된 사람이 없어요";
    } catch (err) { $("sjMsg").textContent = "불러오기 실패 — " + err.message; }
    e.target.value = "";
  };
  r.readAsText(f);
};

if (dl) renderDL();
// 이번 주 유명인 운세 순위는 화면을 먼저 띄운 뒤 남는 시간에 준비 (유명인 52명 사주 계산이 첫 화면을 늦추지 않게)
LUNAR.then(() => { if (window.requestIdleCallback) requestIdleCallback(() => renderCelebRank(), { timeout: 2000 }); else setTimeout(renderCelebRank, 300); });
