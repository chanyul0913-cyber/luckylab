// 로분소 분석 도구(tools.html) 전용 코드 — 첫 화면의 core.js 묶음과 별개로 혼자 동작한다. data.js와 window.TOOLS(make_pages.py가 넣음)를 씀
// 확인: tools.html 콘솔에서 toolsTest() → [] 이면 정상
"use strict";
(() => {
  const $ = id => document.getElementById(id);
  const D = LOTTO.map(r => ({ no: r[0], ymd: r[1], n: r.slice(2, 8), b: r[8], a: [0, r[10], r[13], r[15], r[19] || 50000, r[20] || 5000] })); // 4·5등은 400회까지 금액이 달라 data.js에 따로 있음
  const N = D.length, TOTAL = 8145060;
  const C = (n, k) => { if (k < 0 || k > n) return 0; let r = 1; for (let i = 1; i <= k; i++) r = r * (n - k + i) / i; return Math.round(r); };
  const cls = x => "b" + (x <= 10 ? 1 : x <= 20 ? 2 : x <= 30 ? 3 : x <= 40 ? 4 : 5);
  const ball = (x, extra = "") => `<span class="ball ${cls(x)}${extra}">${x}</span>`;
  const date = s => `${s.slice(0, 4)}.${s.slice(4, 6)}.${s.slice(6)}`;
  const won = v => { const s = v < 0 ? "-" : ""; v = Math.round(Math.abs(v)); if (v < 1e4) return s + v.toLocaleString() + "원";
    const e = Math.floor(v / 1e8), m = Math.floor(v % 1e8 / 1e4); return s + (e ? e.toLocaleString() + "억" + (m ? " " : "") : "") + (m ? m.toLocaleString() + "만" : "") + " 원"; };
  const link = no => `<a href="report/${no}.html">제${no}회</a>`;
  const price = no => no <= 87 ? 2000 : 1000; // 88회부터 한 게임 1,000원
  const rank = (h, bonus) => h === 6 ? 1 : h === 5 ? (bonus ? 2 : 3) : h === 4 ? 4 : h === 3 ? 5 : 0;

  // 지금 살 수 있는 회차 (core.js의 NEXT와 같은 규칙: 토요일 20:00 판매 마감 뒤에는 그다음 회차)
  const nextNo = () => { const y = D[N - 1].ymd; return N + (Date.now() >= Date.UTC(+y.slice(0, 4), +y.slice(4, 6) - 1, +y.slice(6) + 7, 11, 0) ? 2 : 1); };

  // ---------- 내 번호 역대 성적 ----------
  function parse(t) { // 첫 화면 당첨 확인(parseGames)과 같은 규칙
    const games = [], bad = [];
    t.split(/\r?\n/).forEach((line, i) => {
      const n = (line.replace(/\(.*?\)/g, " ").replace(/제\s*\d+\s*회/g, " ").replace(/^\s*\d+\s*[.)]\s/, " ").match(/\d+/g) || []).map(Number);
      if (n.length < 6) return;
      if (n.length > 6 || n.some(x => x < 1 || x > 45) || new Set(n).size !== 6) bad.push(i + 1); else games.push(n.sort((a, b) => a - b));
    });
    return { games, bad };
  }
  const ac = s => { const d = new Set(); s.forEach((x, i) => s.slice(i + 1).forEach(y => d.add(y - x))); return d.size - 5; };
  function past(g) {
    const r = { cnt: [0, 0, 0, 0, 0, 0], sum: 0, cost: 0, wins: [] };
    for (const d of D) {
      r.cost += price(d.no);
      const k = rank(g.filter(x => d.n.includes(x)).length, g.includes(d.b));
      if (k) { r.cnt[k]++; r.sum += d.a[k]; r.wins.push({ d, k }); }
    }
    r.wins.sort((a, b) => a.k - b.k || b.d.no - a.d.no);
    return r;
  }
  // ---------- 인기도: 남들도 많이 사는 번호인가 (TOOLS.pop은 make_pages.py popularity(), 5등 당첨자 수로 추정) ----------
  const heat = g => Math.exp(g.reduce((s, x) => s + TOOLS.pop[x], 0)), HEAT = D.map(d => heat(d.n)).sort((a, b) => a - b); // 비교 기준: 역대 당첨번호(무작위 조합 표본)
  function habits(g) { // 번호별 인기로는 안 잡히는, 사람들이 즐겨 고르는 무늬
    const gap = g.slice(1).map((x, i) => x - g[i]), row = new Set(g.map(x => Math.ceil(x / 7))), col = new Set(g.map(x => x % 7));
    return [gap.every(x => x === gap[0]) && "간격이 똑같은 번호", !gap.every(x => x === 1) && /1,1,1/.test(gap.map(x => x === 1 ? 1 : 0).join()) && "4개 이상 연속 번호",
      g[5] <= 31 && "모두 31 이하(생일 숫자)", (row.size <= 2 || col.size <= 2) && "용지 한두 줄에 몰린 모양", D.some(d => d.n.join() === g.join()) && "이미 1등이었던 번호"].filter(Boolean);
  }
  function heatNote(g) {
    const h = heat(g), v = Math.round((h - 1) * 100), top = HEAT.filter(x => x < h).length / N * 100, bad = habits(g);
    return `<p class="note">👥 <b>인기도 ${h.toFixed(2)}배</b> — ${Math.abs(v) < 3 ? "보통입니다. 1등이 되면 나눌 사람 수도 평균 정도로 예상됩니다." : `1등이 되면 나눌 사람이 평균보다 <b>약 ${Math.abs(v)}% ${v > 0 ? "많을" : "적을"}</b> 것으로 추정됩니다.`} 역대 당첨번호 100개 중 ${Math.round(top)}개보다 많이 팔리는 번호입니다.${bad.length ? ` <b>⚠️ ${bad.join(", ")}</b>: 이런 모양은 즐겨 고르는 사람이 많아 실제로는 더 겹칠 수 있습니다.` : ""}</p>`;
  }
  $("pastGo").onclick = () => {
    const { games, bad } = parse($("pastIn").value), list = games.slice(0, 10);
    $("pastErr").hidden = !!games.length && !bad.length && games.length <= 10;
    $("pastErr").textContent = !games.length ? "한 줄에 1~45 사이의 서로 다른 숫자 6개씩 적어 주세요."
      : [bad.length ? `${bad.join(", ")}번째 줄은 번호가 잘못돼 빼고 계산했어요.` : "", games.length > 10 ? "앞에서부터 10게임만 계산했어요." : ""].join(" ").trim();
    $("pastOut").innerHTML = list.map((g, i) => {
      const r = past(g), odd = g.filter(x => x % 2).length, hi = g.filter(x => x >= 32).length, sum = g.reduce((a, b) => a + b, 0);
      return `<div class="tool-item"><div class="balls sm">${g.map(x => ball(x)).join("")}</div>
        <p class="note">합계 ${sum} (흔한 범위 100~176) · 홀짝 ${odd}:${6 - odd} · 32 이상 ${hi}개 · AC값 ${ac(g)} (7 이상이 약 85%) · 끝수합 ${g.reduce((a, x) => a + x % 10, 0)}</p>
        ${heatNote(g)}
        <table class="rep"><tr>${[1, 2, 3, 4, 5].map(k => `<th>${k}등</th>`).join("")}</tr><tr>${[1, 2, 3, 4, 5].map(k => `<td>${r.cnt[k]}번</td>`).join("")}</tr></table>
        <p class="note">제1회~제${N}회에 매번 샀다면 쓴 돈 <b>${won(r.cost)}</b>, 받은 돈 <b>${won(r.sum)}</b>(세금 전) → <b>${won(r.sum - r.cost)}</b></p>
        ${r.wins.length ? `<p class="note">좋았던 회차: ${r.wins.slice(0, 5).map(w => `${link(w.d.no)} ${w.k}등`).join(" · ")}</p>` : ""}</div>`;
    }).join("");
  };
  let mineIdx = -1;
  $("pastMine").onclick = () => {
    let L = []; try { L = JSON.parse(localStorage.getItem("lottoMine") || "[]"); } catch {}
    if (!L.length) { $("pastErr").hidden = false; $("pastErr").textContent = "이 기기에서 뽑은 번호가 아직 없어요. 첫 화면에서 번호를 뽑으면 자동으로 저장됩니다."; return; }
    mineIdx = (mineIdx + 1) % L.length; $("pastIn").value = L[mineIdx].t; $("pastGo").click();
  };

  // ---------- 번호판 (눌러서 고르기) ----------
  function grid(el, max, onchange) {
    const sel = new Set();
    el.innerHTML = Array.from({ length: 45 }, (_, i) => `<button type="button" aria-pressed="false" data-k="${i + 1}">${i + 1}</button>`).join("");
    const paint = () => el.querySelectorAll("button").forEach(b => { const on = sel.has(+b.dataset.k); b.setAttribute("aria-pressed", on); b.className = on ? cls(+b.dataset.k) : ""; });
    el.onclick = e => { const k = +(e.target.dataset.k || 0); if (!k) return;
      if (sel.has(k)) sel.delete(k); else if (sel.size < max) sel.add(k); else return;
      paint(); onchange([...sel].sort((a, b) => a - b)); };
    return { set(a) { sel.clear(); a.forEach(x => sel.add(x)); paint(); onchange([...sel].sort((x, y) => x - y)); } };
  }

  // ---------- 함께 나온 번호 ----------
  function together(s) {
    const ds = D.filter(d => s.every(x => d.n.includes(x))), c = Array(46).fill(0);
    ds.forEach(d => d.n.forEach(x => { if (!s.includes(x)) c[x]++; }));
    return { ds, c, exp: N * C(45 - s.length, 6 - s.length) / TOTAL };
  }
  const pairGrid = grid($("pairGrid"), 4, s => {
    if (!s.length) { $("pairOut").innerHTML = '<p class="note">번호를 1~4개 눌러 보세요.</p>'; return; }
    const { ds, c, exp } = together(s);
    const top = Array.from({ length: 45 }, (_, i) => i + 1).filter(k => c[k]).sort((a, b) => c[b] - c[a] || a - b).slice(0, 8);
    $("pairOut").innerHTML = `<div class="kpis"><div><small>${s.length > 1 ? "함께 나온" : "나온"} 회차</small><b>${ds.length}회</b></div>
      <div><small>무작위 기대값</small><b>${exp.toFixed(1)}회</b></div>
      <div><small>마지막</small><b>${ds.length ? link(ds[ds.length - 1].no) : "없음"}</b><small>${ds.length ? N - ds[ds.length - 1].no + "회 전" : ""}</small></div></div>`
      + (top.length ? `<h3>같이 많이 나온 번호</h3><div class="pairTop">${top.map(k => `<div class="mini">${ball(k)}<span>${c[k]}회</span></div>`).join("")}</div>` : "")
      + (ds.length ? `<h3>최근에 나온 회차</h3><p class="note">${ds.slice(-10).reverse().map(d => `${link(d.no)} (${date(d.ymd)})`).join(" · ")}</p>` : "");
  });

  // ---------- 보장 조합기 ----------
  const bits = x => { let c = 0; while (x) { x &= x - 1; c++; } return c; };
  const subsets = (n, k) => { const o = []; for (let m = 0; m < 1 << n; m++) if (bits(m) === k) o.push(m); return o; };
  // 묶음 n개에서 m개가 당첨번호일 때 어느 한 줄은 t개 이상 맞게: 아직 못 덮은 경우를 가장 많이 덮는 줄부터 고름(최소 줄 수라는 보장은 없음)
  function wheel(n, t, m) {
    const tk = subsets(n, 6); if (t === 6) return tk;
    const goals = subsets(n, m), cover = tk.map(a => goals.reduce((o, g, i) => { if (bits(a & g) >= t) o.push(i); return o; }, []));
    let best = null, seed = 1; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, end = performance.now() + 500;
    for (let run = 0; run < 30 && (!run || performance.now() < end); run++) {
      const done = new Uint8Array(goals.length), out = []; let left = goals.length;
      while (left) { let bi = 0, bv = -1;
        for (let i = 0; i < tk.length; i++) { let v = 0; for (const g of cover[i]) v += 1 - done[g]; v += R() * .9; if (v > bv) { bv = v; bi = i; } }
        for (const g of cover[bi]) if (!done[g]) { done[g] = 1; left--; }
        out.push(tk[bi]); }
      if (!best || out.length < best.length) best = out;
    }
    return best;
  }
  const worst = (n, lines, k) => Math.min(...subsets(n, k).map(g => Math.max(...lines.map(a => bits(a & g))))); // k개가 들었을 때 가장 운 나쁜 경우의 최고 줄
  let wheelSel = [], wheelText = "";
  const wheelGrid = grid($("wheelGrid"), 12, s => { wheelSel = s; $("wheelN").textContent = `${s.length}개 고름 (7~12개)`; $("wheelGo").disabled = s.length < 7; });
  $("wheelRnd").onclick = () => { const a = Array.from({ length: 45 }, (_, i) => i + 1), o = []; while (o.length < 10) o.push(a.splice(Math.floor(Math.random() * a.length), 1)[0]); wheelGrid.set(o); };
  $("wheelGo").onclick = () => {
    const n = wheelSel.length, [t, m] = $("wheelT").value.split(",").map(Number), L = wheel(n, t, m);
    const games = L.map(a => wheelSel.filter((_, i) => a >> i & 1)).sort((a, b) => { const i = a.findIndex((x, j) => x !== b[j]); return i < 0 ? 0 : a[i] - b[i]; });
    wheelText = `로또 6/45 보장 조합 ${games.length}게임\n` + games.map((g, i) => `${i + 1}. ${g.join(" ")}`).join("\n");
    const rows = [3, 4, 5, 6].map(k => { const p = C(n, k) * C(45 - n, 6 - k) / TOTAL;
      return `<tr><td>${k}개</td><td>${p >= .01 ? (p * 100).toFixed(1) + "%" : "약 " + Math.round(1 / p).toLocaleString() + "회에 1번"}</td><td>${worst(n, L, k)}개 이상</td></tr>`; }).join("");
    $("wheelOut").innerHTML = `<div class="kpis"><div><small>필요한 게임</small><b>${games.length}게임</b></div><div><small>금액</small><b>${won(games.length * 1000)}</b></div>
      <div><small>1등 확률</small><b>${games.length.toLocaleString()} / 814만</b><small>무작위 ${games.length}게임과 같음</small></div></div>
      ${games.length > 100 ? '<p class="warn">로또는 한 사람이 한 회차에 10만 원(100게임)까지만 살 수 있습니다. 번호 수를 줄이거나 보장 단계를 낮춰 주세요.</p>' : ""}
      <table class="rep"><tr><th>내 묶음에 든 당첨번호</th><th>그럴 확률</th><th>가장 잘 맞은 줄</th></tr>${rows}</table>
      <div class="wheelList">${games.map((g, i) => `<div><small>${i + 1}</small><span class="balls sm">${g.map(x => ball(x)).join("")}</span></div>`).join("")}</div>
      <p class="row"><button id="wheelCopy" type="button">번호 복사</button>${games.length <= 100 ? '<button id="wheelBuy" type="button">🎫 샀어요</button>' : ""}<span class="toast" id="wheelToast" role="status"></span></p>`;
    if ($("wheelBuy")) $("wheelBuy").onclick = () => { // 첫 화면 '내 구매 기록'(strategies.js addBuy)과 같은 형식·같은 상한
      let msg = "저장하지 못했어요";
      try { const B = JSON.parse(localStorage.getItem("lottoBuy") || "[]"), no = nextNo(), key = JSON.stringify(games);
        if (B.some(e => e.no === no && JSON.stringify(e.g) === key)) msg = "이미 기록한 번호예요";
        else if (B.length >= 500) msg = "기록이 가득 찼어요. 첫 화면에서 오래된 기록을 지워 주세요";
        else { localStorage.setItem("lottoBuy", JSON.stringify([{ no, at: Date.now(), g: games }, ...B])); msg = `제${no}회 ${games.length}게임을 첫 화면 '내 구매 기록'에 남겼어요`; } } catch {}
      $("wheelToast").textContent = msg; };
    $("wheelCopy").onclick = async () => { let ok = true; try { await navigator.clipboard.writeText(wheelText); } catch { ok = false; }
      $("wheelToast").textContent = ok ? "복사했어요" : "복사 실패 — 직접 선택해 복사하세요"; };
  };

  // ---------- 실수령액 ----------
  // 200만 원까지 비과세. 넘으면 (당첨금 - 구입비 1,000원)의 3억 원까지 22%, 3억 초과분 33% (지방소득세 포함)
  const tax = a => { if (a <= 2e6) return 0; const x = a - 1000; return Math.floor(Math.min(x, 3e8) * .22 + Math.max(0, x - 3e8) * .33); };
  function showTax() {
    const a = Math.round(+$("taxIn").value * 1e4), t = tax(a);
    $("taxOut").innerHTML = a > 0 && a <= 1e12 ? `<div class="kpis"><div><small>당첨금</small><b>${won(a)}</b></div><div><small>세금</small><b>${won(t)}</b><small>${(t / a * 100).toFixed(1)}%</small></div><div><small>실수령액</small><b>${won(a - t)}</b></div></div>` : '<p class="note">당첨금을 만 원 단위로 적어 주세요.</p>';
  }
  $("taxIn").oninput = showTax;
  document.querySelectorAll("[data-tax]").forEach(b => b.onclick = () => { $("taxIn").value = Math.round(b.dataset.tax / 1e4); showTax(); });

  // ---------- 구매 시뮬레이터 ----------
  const WAYS = [1, 6, 228, 11115, 182780];
  const CUM = WAYS.reduce((o, w) => (o.push((o[o.length - 1] || 0) + w / TOTAL), o), []);
  function buy(n, prize, cnt) { let s = 0; for (let i = 0; i < n; i++) { const u = Math.random(); if (u < CUM[4]) { const k = CUM.findIndex(c => u < c); s += prize[k]; if (cnt) cnt[k]++; } } return s; }
  $("simGo").onclick = () => {
    const w = +$("simG").value, y = +$("simY").value, n = w * 52 * y, cost = n * 1000, cnt = [0, 0, 0, 0, 0], P = TOOLS.net;
    const got = buy(n, P, cnt), all = Array.from({ length: 1000 }, () => buy(n, P)).sort((a, b) => a - b), plus = all.filter(x => x > cost).length;
    $("simOut").innerHTML = `<div class="kpis"><div><small>쓴 돈</small><b>${won(cost)}</b><small>${n.toLocaleString()}게임</small></div><div><small>받은 돈(세후)</small><b>${won(got)}</b></div><div><small>결과</small><b>${won(got - cost)}</b></div></div>
      <table class="rep"><tr>${[1, 2, 3, 4, 5].map(k => `<th>${k}등</th>`).join("")}</tr><tr>${cnt.map(c => `<td>${c}번</td>`).join("")}</tr></table>
      <p class="note">똑같이 산 사람이 1,000명이라면: 이익을 본 사람 <b>${plus}명</b>, 딱 가운데 사람은 쓴 돈의 <b>${(all[500] / cost * 100).toFixed(0)}%</b>를 돌려받았습니다. 누를 때마다 새로 추첨합니다.</p>`;
  };

  pairGrid.set([]); wheelGrid.set([]); showTax();
  window.toolsTest = () => {
    const bad = [], ok = (c, m) => { if (!c) bad.push(m); };
    ok(tax(2e6) === 0 && tax(2e9) === 626999670, "세금 계산"); // (20억-1천)의 3억까지 22% + 나머지 33%
    ok(WAYS.join() === [C(6, 6), 6, 6 * 38, C(6, 4) * C(39, 2), C(6, 3) * C(39, 3)].join(), "등수별 경우의 수");
    for (const [n, t, m] of [[7, 3, 3], [8, 4, 4], [10, 3, 3], [10, 4, 5], [12, 3, 4], [12, 5, 6]]) ok(worst(n, wheel(n, t, m), m) >= t, `보장 조합 ${n}개 ${t}/${m}`);
    ok(wheel(8, 6, 6).length === 28, "전체 조합 수");
    const L = D[N - 1]; ok(past(L.n).cnt[1] >= 1 && past(L.n).wins[0].k === 1, "역대 성적: 1등 조합");
    ok(together([L.n[0]]).ds.every(d => d.n.includes(L.n[0])) && Math.abs(together([1]).exp - N * 6 / 45) < .01, "함께 나온 번호");
    ok(TOOLS.pop.length === 46 && Math.abs(TOOLS.pop.reduce((a, b) => a + b)) < .01 && Math.abs(HEAT[N >> 1] - 1) < .05 && HEAT[0] > .5 && HEAT[N - 1] < 2, "인기도 범위");
    ok(habits([1, 2, 3, 4, 5, 6]).length === 3 && habits([3, 10, 17, 24, 31, 38]).length === 2 && habits([5, 6, 7, 8, 20, 41]).join() === "4개 이상 연속 번호" && !habits([3, 12, 19, 27, 34, 42]).length && habits(L.n).includes("이미 1등이었던 번호"), "인기 무늬 경고");
    ok(ac([1, 2, 3, 4, 5, 6]) === 0, "AC값"); ok(parse("1. 1 2 3 4 5 6\n2. 1 1 2 3 4 5").bad.join() === "2", "번호 읽기");
    return bad;
  };
})();
