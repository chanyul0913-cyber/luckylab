// 로분소 통계 화면(stats.html) 전용 — 번호를 누르면 그 번호의 전체 기록을 여는 창. data.js만 씀 (첫 화면의 core.js 묶음과 별개)
// 확인: stats.html 콘솔에서 numTest() → [] 이면 정상
"use strict";
(() => {
  const $ = id => document.getElementById(id), D = LOTTO.map(r => ({ no: r[0], ymd: r[1], n: r.slice(2, 8), b: r[8] })), N = D.length, P = 6 / 45;
  const cls = k => "ball b" + (k <= 10 ? 1 : k <= 20 ? 2 : k <= 30 ? 3 : k <= 40 ? 4 : 5);
  const ball = k => `<button type="button" class="${cls(k)}" data-n="${k}" aria-label="${k}번 기록 보기">${k}</button>`;
  const pct = v => (v * 100).toFixed(1) + "%", GAPS = [[1, 5], [6, 10], [11, 20], [21, Infinity]];
  function stat(k) {
    const pos = [], years = {}, mate = Array(46).fill(0);
    D.forEach((d, i) => {
      const y = d.ymd.slice(0, 4), has = d.n.includes(k);
      years[y] = (years[y] || 0) + has;
      if (has) { pos.push(i); d.n.forEach(x => mate[x]++); }
    });
    mate[k] = 0;
    const gap = pos.slice(1).map((p, j) => p - pos[j]), chance = pos.filter(p => p < N - 1).length; // 최신 회차는 다음 회차가 아직 없음
    return { k, pos, years, mate, gap, again: gap.filter(g => g === 1).length, chance, bonus: D.filter(d => d.b === k).length,
      r50: pos.filter(p => p >= N - 50).length, rest: N - 1 - pos[pos.length - 1], z: (pos.length - N * P) / Math.sqrt(N * P * (1 - P)) };
  }
  const gapTheory = ([a, b]) => (1 - P) ** (a - 1) - (b === Infinity ? 0 : (1 - P) ** b); // a~b회 만에 다시 나올 확률
  function html(s) {
    const ys = Object.keys(s.years), mx = Math.max(...ys.map(y => s.years[y]), 1);
    const top = s.mate.map((c, x) => [x, c]).slice(1).filter(m => m[0] !== s.k).sort((a, b) => b[1] - a[1] || a[0] - b[0]), few = top.slice().reverse().slice(0, 4);
    const mini = l => `<div class="pairTop">${l.map(([x, c]) => `<div class="mini">${ball(x)}<span>${c}회</span></div>`).join("")}</div>`;
    return `<div class="kpis"><div><small>전체 출현</small><b>${s.pos.length}회</b><small>기대값 ${(N * P).toFixed(0)}회</small></div>
      <div><small>최근 50회</small><b>${s.r50}회</b><small>기대값 ${(50 * P).toFixed(1)}회</small></div>
      <div><small>지금 쉬는 중</small><b>${s.rest ? s.rest + "회째" : "직전에 나옴"}</b><small>가장 길게 ${Math.max(s.rest, ...s.gap.map(g => g - 1))}회 쉼</small></div>
      <div><small>보너스 번호로</small><b>${s.bonus}회</b><small>기대값 ${(N / 45).toFixed(0)}회</small></div></div>
    <p class="note">${Math.abs(s.z) < 2 ? "전체 출현 횟수는 <b>우연으로 흔히 생기는 범위 안</b>입니다." : "전체 출현 횟수가 기대값에서 조금 벗어나 있지만, 번호가 45개면 <b>두 개쯤은 우연만으로도</b> 이렇게 됩니다."} 다음 회차에 나올 확률은 어느 번호나 13.3%로 같습니다.</p>
    <h3>연도별 출현 횟수</h3>
    <div class="nyr" role="img" aria-label="${ys.map(y => `${y}년 ${s.years[y]}회`).join(", ")}">${ys.map((y, i) => `<div title="${y}년 ${s.years[y]}회"><b>${s.years[y]}</b><i style="height:${s.years[y] / mx * 70}px"></i><span>${i % 4 ? "" : y.slice(2)}</span></div>`).join("")}</div>
    <p class="note">한 해 52번 추첨이면 평균 7회쯤 나옵니다. ${ys[0]}년과 ${ys[ys.length - 1]}년은 한 해가 다 차지 않아 적을 수 있습니다.</p>
    <h3>몇 회 만에 다시 나왔나</h3>
    <table class="rep"><tr><th>간격</th><th>횟수</th><th>실제</th><th>이론</th></tr>${GAPS.map(g => { const c = s.gap.filter(x => x >= g[0] && x <= g[1]).length;
      return `<tr><td>${g[1] === Infinity ? g[0] + "회 이상" : g.join("~") + "회"}</td><td>${c}회</td><td>${pct(c / s.gap.length)}</td><td>${pct(gapTheory(g))}</td></tr>`; }).join("")}</table>
    <p class="note">나온 바로 다음 회차에 또 나온 것은 ${s.chance}번 중 ${s.again}번(${pct(s.again / s.chance)})입니다. 이론값은 13.3%입니다.</p>
    <h3>함께 많이 나온 번호</h3>${mini(top.slice(0, 4))}<h3>함께 적게 나온 번호</h3>${mini(few)}
    <p class="note">${s.pos.length}번 나오는 동안 다른 번호 하나와 함께 나올 기대값은 ${(s.pos.length * 5 / 44).toFixed(1)}회입니다.</p>
    <h3>최근 나온 회차</h3><p class="note">${s.pos.slice(-10).reverse().map(p => `<a href="report/${D[p].no}.html">제${D[p].no}회</a>`).join(" · ")}</p>`;
  }
  const dlg = $("numDlg");
  function open(k) {
    $("numHead").innerHTML = `<span class="${cls(k)}" aria-hidden="true">${k}</span> <span>${k}번 기록</span>`; $("numBody").innerHTML = html(stat(k)); dlg.dataset.k = k;
    if (!dlg.open) dlg.showModal ? dlg.showModal() : (dlg.setAttribute("open", ""), dlg.scrollIntoView()); // 옛 아이폰에는 showModal이 없음
    $("numBody").scrollTop = 0; history.replaceState(null, "", "#n" + k);
  }
  const close = () => { dlg.close ? dlg.close() : dlg.removeAttribute("open"); };
  const move = s => open((+dlg.dataset.k + s + 44) % 45 + 1);
  document.addEventListener("click", e => { const b = e.target.closest("button[data-n]"); if (b) open(+b.dataset.n); else if (e.target === dlg) close(); });
  $("numPrev").onclick = () => move(-1); $("numNext").onclick = () => move(1); $("numClose").onclick = close;
  dlg.addEventListener("close", () => history.replaceState(null, "", location.pathname + location.search));
  const fromHash = () => { const m = location.hash.match(/^#n(\d{1,2})$/); if (m && m[1] >= 1 && m[1] <= 45) open(+m[1]); };
  addEventListener("hashchange", fromHash); fromHash();

  window.numTest = () => {
    const bad = [], S = Array.from({ length: 45 }, (_, i) => stat(i + 1)), sum = f => S.reduce((a, s) => a + f(s), 0);
    if (sum(s => s.pos.length) !== N * 6 || sum(s => s.bonus) !== N || sum(s => s.r50) !== 300) bad.push("번호 기록: 출현 횟수 합계 이상");
    if (sum(s => s.mate.reduce((a, b) => a + b)) !== N * 30) bad.push("번호 기록: 함께 나온 횟수 합계 이상");
    if (Math.abs(GAPS.reduce((a, g) => a + gapTheory(g), 0) - 1) > 1e-9) bad.push("번호 기록: 간격 이론값 합이 100%가 아님");
    document.querySelectorAll("#numTable tbody tr").forEach(r => { // 파이썬이 만든 표와 대조
      const v = [...r.cells].map(c => +c.dataset.v), s = S[v[0] - 1];
      if (v[1] !== s.pos.length || v[2] !== s.r50 || v[3] !== s.rest || v[6] !== s.bonus) bad.push(`번호 기록: ${v[0]}번이 표와 다름`);
    });
    document.querySelector("#numTable button[data-n='45']").click();
    if (!dlg.open || !$("numBody").textContent.includes("연도별")) bad.push("번호 기록: 공을 눌러도 창이 안 열림");
    $("numNext").click(); if (dlg.dataset.k !== "1") bad.push("번호 기록: 다음 번호로 넘어가지 않음");
    if (dlg.scrollWidth > dlg.clientWidth || $("numBody").scrollWidth > $("numBody").clientWidth) bad.push("번호 기록: 창이 가로로 넘침");
    close(); return bad;
  };
})();
