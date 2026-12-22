"""로분소 부가 페이지 생성기 — 배포 때 GitHub Actions가 실행 (python make_pages.py _site 실행번호)

만드는 것 (모두 자동 생성, 저장소에 커밋하지 않음 — .gitignore):
  report/회차.html   회차별 분석 리포트 (1회~최신, 당첨번호·당첨금·번호 특성·추첨 전 상태·딥러닝 예측 비교)
  report/index.html  리포트 목록
  stats.html         통계 대시보드
  tools.html         분석 도구 (화면 코드는 js/tools.js)
  about.html · method.html · terms.html · privacy.html   서비스 소개·분석 방법론·이용약관·개인정보처리방침
  404.html           없는 주소 안내
  sitemap.xml        검색엔진 제출용 (위 페이지 전부)
입력: lotto645.csv, dlhist.json(없으면 딥러닝 비교만 생략)
내 PC에서 미리 보기: python -I -X utf8 make_pages.py .   → http://localhost:8790/report/
"""
import csv
import html
import json
import os
import sys
from collections import Counter
from itertools import combinations
from math import comb

OUT = sys.argv[1] if len(sys.argv) > 1 else "."
VER = sys.argv[2] if len(sys.argv) > 2 else ""
SITE = "https://chanyul0913-cyber.github.io/luckylab/"
REPO = "https://github.com/chanyul0913-cyber/luckylab"
TODAY_RULES = "2026년 12월 22일"   # 약관·개인정보처리방침 시행일 (내용을 바꾸면 날짜도 바꿈)
PRETENDARD = ('<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/'
              'pretendardvariable-dynamic-subset.min.css" media="print" data-font integrity="sha384-GIdEBaqGN9mNkDkMkzMHW8EKUqtpPIe/sLj1X7DIrnc9uPtLROJgmuDlh+3rBw0j" '
              'crossorigin="anonymous" referrerpolicy="no-referrer">')
ODDS = "8,145,060분의 1"

# ---------- 데이터 ----------
D = []
with open("lotto645.csv", encoding="utf-8") as f:
    for r in csv.DictReader(f):
        v = list(r.values())
        D.append({"no": int(v[0]), "ymd": v[1], "n": sorted(int(x) for x in v[2:8]), "b": int(v[8]),
                  "w": [int(v[9]), int(v[11]), int(v[13]), int(v[15]), int(v[17])],
                  "a": [int(v[10]), int(v[12]), int(v[14]), int(v[16]), int(v[18])],
                  "tot": int(v[19]), "sales": int(v[20]) if int(v[19]) else 0,   # 당첨자 발표 전이면 판매액이 있어도 '집계 전'
                  "way": [int(x) for x in v[21:24]]})   # 1등 자동·수동·반자동 게임 수 (262회부터)
assert all(d["no"] == i + 1 for i, d in enumerate(D)), "회차가 빠짐없이 이어져야 함"
N = len(D)
LAST = D[-1]
try:
    DLH = json.load(open("dlhist.json", encoding="utf-8"))
    if DLH.get("from") != 101 or len(DLH["p"]) != DLH["last"] - 100: DLH = None
except (OSError, ValueError):
    DLH = None


def esc(s): return html.escape(str(s))
def date(ymd): return f"{ymd[:4]}.{ymd[4:6]}.{ymd[6:]}"
def kdate(ymd): return f"{int(ymd[:4])}년 {int(ymd[4:6])}월 {int(ymd[6:])}일"
def cls(k): return "b1" if k <= 10 else "b2" if k <= 20 else "b3" if k <= 30 else "b4" if k <= 40 else "b5"
def ball(k, extra=""): return f'<span class="ball {cls(k)}{extra}">{k}</span>'
def nball(k): return f'<button type="button" class="ball {cls(k)}" data-n="{k}" aria-label="{k}번 기록 보기">{k}</button>'   # 누르면 상세 창(js/number.js)
def balls(d, sm=False):
    return (f'<div class="balls{" sm" if sm else ""}">' + "".join(ball(k) for k in d["n"])
            + f'<span class="plus">+</span>{ball(d["b"])}</div>')


# 바탕 밝게·어둡게 스위치 (첫 화면 index.html과 같은 코드 — 바꾸면 둘 다)
THEME_HEAD = '<script>/* 바탕 밝게·어둡게 선택(이 기기에만 저장, lottoTheme) — 화면이 깜빡이지 않게 머리 부분에서 먼저 적용 */\n(function(){var d=document.documentElement;try{var t=localStorage.getItem("lottoTheme");if(t==="dark"||t==="light")d.dataset.theme=t}catch(e){}\nfunction dark(){return d.dataset.theme?d.dataset.theme==="dark":matchMedia("(prefers-color-scheme: dark)").matches}\nfunction sync(){var b=document.querySelector(".thm");if(b){b.setAttribute("aria-checked",dark());b.title=dark()?"밝은 바탕으로":"어두운 바탕으로"}}\nwindow.toggleTheme=function(){var t=dark()?"light":"dark";d.dataset.theme=t;try{localStorage.setItem("lottoTheme",t)}catch(e){}sync()};\ndocument.addEventListener("DOMContentLoaded",function(){sync();document.querySelector("[data-font]").media="all"})})();</script>\n'
THEME_BTN = '<button class="thm" type="button" role="switch" aria-checked="false" aria-label="어두운 바탕" onclick="toggleTheme()"><span class="k"><svg class="sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg><svg class="moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 14.2A7.5 7.5 0 0 1 9.8 4.5a7.5 7.5 0 1 0 9.7 9.7z"/></svg></span></button>\n'


def won(x):
    if x >= 10**12:  # 조 단위는 만 원 아래를 생략 (예: 52조 7,829억 원)
        j, e = divmod(x, 10**12); e //= 10**8
        return f"{j:,}조" + (f" {e:,}억" if e else "") + " 원"
    if x >= 10**8:
        e, m = divmod(x, 10**8); m //= 10**4
        return f"{e:,}억" + (f" {m:,}만" if m else "") + " 원"
    if x >= 10**4: return f"{x // 10**4:,}만" + (f" {x % 10**4:,}" if x % 10**4 else "") + " 원"
    return f"{x:,}원"


def net(a):
    """세금 뺀 금액: 200만 원까지 비과세, 넘으면 (당첨금-1,000원)의 3억까지 22%·초과분 33% (js/tools.js의 tax와 같은 계산)"""
    if a <= 2_000_000: return a
    x = a - 1000
    return a - (min(x, 3 * 10**8) * 22 + max(0, x - 3 * 10**8) * 33) // 100


# ---------- 공통 틀 ----------
def page(path, title, desc, body, extra_head=""):
    depth = path.count("/")
    R = "../" * depth
    home = R or "./"
    v = f"?v={VER}" if VER else ""
    nav = [(f"{home}#pick", "번호 받기"), (f"{home}#checkCard", "당첨 확인"), (f"{R}report/", "회차 리포트"),
           (f"{R}stats.html", "통계"), (f"{R}tools.html", "분석 도구"), (f"{R}method.html", "분석 방법론")]
    navh = "".join(f'<a href="{h}">{t}</a>' for h, t in nav)
    canon = SITE + ("" if path == "index.html" else path.replace("index.html", ""))
    doc = f"""<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} | 로분소</title>
<meta name="description" content="{esc(desc)}">
<meta name="theme-color" content="#1e3a8a">
<link rel="canonical" href="{canon}">
<meta property="og:type" content="website"><meta property="og:site_name" content="로분소">
<meta property="og:title" content="{esc(title)} | 로분소"><meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canon}"><meta property="og:image" content="{SITE}og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="{R}icon-192.png">
{PRETENDARD}
<link rel="stylesheet" href="{R}style.css{v}">
{THEME_HEAD}{extra_head}</head>
<body class="sub">
<header class="top">
  <div class="in">
    <a class="brand" href="{home}" aria-label="로분소 처음으로">
      <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true"><circle cx="14" cy="18" r="12" fill="#d4a017"/><circle cx="24" cy="18" r="11" fill="#d9453b" stroke="#1e3a8a" stroke-width="2"/><circle cx="10.5" cy="13.5" r="3.5" fill="#fff" opacity=".5"/><text x="24" y="22.5" text-anchor="middle" font-size="12" font-weight="800" fill="#fff" font-family="sans-serif">45</text></svg>
      <span><b>로분소</b><small>로또 6/45 데이터 분석소</small></span>
    </a>
    {THEME_BTN}    <nav aria-label="주요 메뉴">{navh}</nav>
  </div>
</header>
<main>
{body}
</main>
{footer(R)}
</body>
</html>
"""
    full = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(full) or ".", exist_ok=True)
    with open(full, "w", encoding="utf-8", newline="\n") as f:
        f.write(doc)


def footer(R):
    home = R or "./"
    return f"""<footer class="foot">
  <div class="cols">
    <div><h2>이용 안내</h2><p>로또는 매 회차 독립된 무작위 추첨입니다. 이 사이트의 어떤 전략도 1등 확률({ODDS})을 높이지 않으며, 재미와 참고용입니다.</p></div>
    <div><h2>데이터 출처</h2><p>당첨번호·당첨금: <a href="https://www.dhlottery.co.kr/" rel="noopener" target="_blank">동행복권</a> 공식 발표<br>마지막 반영: 제{LAST["no"]}회 ({date(LAST["ymd"])})</p></div>
    <div><h2>개인정보</h2><p>입력한 사주·뽑은 번호·구매 기록은 이 기기의 브라우저에만 저장되며 어디로도 전송되지 않습니다.</p></div>
  </div>
  <p class="links"><a href="{home}">처음으로</a><a href="{home}#guide">사용 설명서</a><a href="{R}about.html">서비스 소개</a><a href="{R}method.html">분석 방법론</a><a href="{R}report/">회차 리포트</a><a href="{R}stats.html">통계 대시보드</a><a href="{R}tools.html">분석 도구</a><a href="{R}terms.html">이용약관</a><a href="{R}privacy.html"><b>개인정보처리방침</b></a></p>
  <p class="copy">© 2026 로분소 · 동행복권과 무관한 독립 데이터 분석 서비스입니다.</p>
</footer>"""


HONEST = (f'<p class="warn">이 리포트는 이미 끝난 추첨의 기록과 통계입니다. 로또는 매 회차 독립된 무작위 추첨이라 '
          f'과거 기록으로 다음 번호를 맞힐 수 없고, 1등 확률은 어떤 방법으로든 {ODDS}입니다.</p>')


# ---------- 회차별 리포트 ----------
def bitmask(n): return sum(1 << k for k in n)


def pop(x): return bin(x).count("1")


def reports():
    freq = [0] * 46            # 그 회차 '전'까지 역대 출현 수
    lastseen = [0] * 46        # 마지막 출현 회차 (0 = 아직 없음)
    masks, sums = [], []
    for i, d in enumerate(D):
        n, no = d["n"], d["no"]
        prev = D[i - 1] if i else None
        recent = Counter(k for x in D[max(0, i - 50):i] for k in x["n"])
        s = sum(n)
        sums.append(s)
        below = sum(1 for x in sums if x < s) / len(sums) * 100
        odd = sum(k % 2 for k in n)
        high = sum(k >= 23 for k in n)
        zones = [sum(lo <= k <= lo + 9 for k in n) for lo in (1, 11, 21, 31, 41)]
        cons = sum(1 for a, b in zip(n, n[1:]) if b - a == 1)
        carry = len(set(n) & set(prev["n"])) if prev else 0
        m = bitmask(n)
        best, bestno = 0, None
        for j, pm in enumerate(masks):
            c = pop(m & pm)
            if c >= best: best, bestno = c, j + 1    # 같은 개수면 가장 최근 회차
        masks.append(m)

        # 1) 당첨 요약
        w, a = d["w"], d["a"]
        if not d["sales"] and not w[0]:
            kpi = '<p class="note">당첨금 집계 전입니다. 동행복권 발표 뒤 자동으로 채워집니다.</p>'
            prize = ""
        else:
            kpi = f"""<div class="kpis">
  <div><small>1등 당첨자</small><b>{w[0]:,}명</b>{f'<small>자동 {d["way"][0]} · 수동 {d["way"][1]} · 반자동 {d["way"][2]}</small>' if sum(d["way"]) else ""}</div>
  <div><small>1등 1인당</small><b>{won(a[0]) if w[0] else "당첨자 없음"}</b>{f"<small>세금 빼면 약 {won(net(a[0]))}</small>" if w[0] else ""}</div>
  <div><small>총 판매액</small><b>{won(d["sales"]) if d["sales"] else "기록 없음"}</b></div>
  <div><small>총 당첨자</small><b>{d["tot"]:,}명</b></div>
</div>"""
            rows = "".join(f"<tr><td>{r}등</td><td>{cond}</td><td>{w[r - 1]:,}명</td><td>{won(a[r - 1]) if w[r - 1] else '-'}</td><td>{won(net(a[r - 1])) if w[r - 1] else '-'}</td></tr>"
                           for r, cond in [(1, "6개 일치"), (2, "5개 + 보너스"), (3, "5개 일치"), (4, "4개 일치"), (5, "3개 일치")])
            prize = f'<h2 class="sm">등수별 당첨 결과</h2><div class="tblwrap" tabindex="0" role="region" aria-label="옆으로 밀어 보는 표"><table class="rep"><tr><th>등수</th><th>조건</th><th>당첨자</th><th>1인당 당첨금</th><th>세후(지금 세율)</th></tr>{rows}</table></div>'

        # 2) 번호 특성
        trait = f"""<table class="rep">
<tr><th>항목</th><th>이번 회차</th><th>설명</th></tr>
<tr><td>번호 합계</td><td>{s}</td><td>1회~이번 회차의 {below:.0f}%가 이보다 작음 (평균 138 안팎)</td></tr>
<tr><td>홀수 : 짝수</td><td>{odd} : {6 - odd}</td><td>3:3이 가장 흔함 (약 33%)</td></tr>
<tr><td>낮은 수(1~22) : 높은 수(23~45)</td><td>{6 - high} : {high}</td><td></td></tr>
<tr><td>구간 분포</td><td>{" · ".join(map(str, zones))}</td><td>1~10 · 11~20 · 21~30 · 31~40 · 41~45</td></tr>
<tr><td>연속 번호 쌍</td><td>{cons}쌍</td><td>약 절반의 회차에 1쌍 이상 나옴</td></tr>
<tr><td>직전 회차와 겹친 번호(이월수)</td><td>{carry}개</td><td>{"첫 회차" if not prev else f"제{prev['no']}회 기준"}</td></tr>
<tr><td>과거 회차와 가장 많이 겹침</td><td>{best}개</td><td>{f'<a href="{bestno}.html">제{bestno}회</a>' if bestno else "첫 회차"}</td></tr>
</table>"""

        # 3) 당첨번호의 추첨 전 상태 (그 회차 전 데이터만 사용)
        if i:
            st_rows = []
            for k in n:
                g = f"{no - lastseen[k]}회 만" if lastseen[k] else "처음 출현"
                st_rows.append(f'<tr><td><a class="nlink" href="../stats.html#n{k}" aria-label="{k}번 전체 기록 보기">{ball(k)}</a></td><td>{freq[k]}회</td><td>{recent[k]}회</td><td>{g}</td></tr>')
            exp = min(i, 50) * 6 / 45
            state = (f'<h2 class="sm">당첨번호는 추첨 전에 어떤 상태였나</h2><p class="note">제{no}회 추첨 <b>이전</b> 기록만으로 본 상태입니다. '
                     f'최근 {min(i, 50)}회 기대 출현 수는 {exp:.1f}회입니다. 번호를 누르면 그 번호의 전체 기록이 열립니다.</p>'
                     f'<table class="rep"><tr><th>번호</th><th>역대 출현</th><th>최근 {min(i, 50)}회</th><th>직전 출현 후</th></tr>{"".join(st_rows)}</table>')
        else:
            state = ""

        # 4) 딥러닝 예측 비교 (50회마다 다시 학습한 모델이 그 회차 전에 낸 예측)
        dl = ""
        if DLH and 101 <= no <= DLH["last"]:
            p = DLH["p"][no - 101]
            order = sorted(range(1, 46), key=lambda k: -p[k - 1])
            rank = {k: order.index(k) + 1 for k in range(1, 46)}
            top6 = sorted(order[:6])
            hit = len(set(top6) & set(n))
            dl = (f'<h2 class="sm">딥러닝 예측과 비교</h2><p class="note">LSTM 모델이 제{no}회 추첨 <b>전에</b> 낸 번호별 출현 확률 순위입니다 '
                  f'(1위 = 가장 높게 본 번호, 45위 = 가장 낮게 본 번호). 무작위라면 상위 6개 중 평균 0.8개가 맞습니다.</p>'
                  f'<div class="balls sm">' + "".join(ball(k, " hitball" if k in n else " miss") for k in top6) + '</div>'
                  f'<p class="note">예측 상위 6개 중 <b>{hit}개</b> 일치 · 당첨번호의 예측 순위: '
                  + ", ".join(f"{k}번 {rank[k]}위" for k in n) + "</p>")

        nav = '<p class="pn">' + (f'<a href="{no - 1}.html">← 제{no - 1}회</a>' if i else "<span></span>") \
            + '<a href="./">리포트 목록</a>' + (f'<a href="{no + 1}.html">제{no + 1}회 →</a>' if no < N else "<span></span>") + "</p>"
        body = f"""<p class="crumbs"><a href="../">처음</a> › <a href="./">회차 리포트</a> › 제{no}회</p>
<section class="card">
  <h1>제{no}회 로또 6/45 분석 리포트</h1>
  <p class="note">{kdate(d["ymd"])} 추첨 · 동행복권 공식 발표 기준</p>
  <div style="margin:14px 0">{balls(d)}</div>
  {kpi}
  {HONEST}
</section>
<section class="card">{prize}
  <h2 class="sm">번호 특성</h2>{trait}
  {state}
  {dl}
</section>
<section class="card cta">
  <p>제{N + 1}회 번호가 필요하신가요? 통계·AI 등 전략 15가지와 과거 성적표는 첫 화면에서 볼 수 있습니다.</p>
  <p class="row"><a class="btn primary" href="../#pick">번호 받으러 가기</a><a class="btn" href="../#checkCard">내 번호 당첨 확인</a></p>
</section>
{nav}"""
        page(f"report/{no}.html", f"제{no}회 로또 당첨번호 분석 ({date(d['ymd'])})",
             f"로또 6/45 제{no}회({date(d['ymd'])}) 당첨번호 {', '.join(map(str, n))} + 보너스 {d['b']}. 등수별 당첨금, 번호 특성, 추첨 전 출현 기록, 딥러닝 예측 비교.",
             body)
        for k in n:
            freq[k] += 1
            lastseen[k] = no


def report_index():
    recent = "".join(f'<li><a href="{d["no"]}.html"><b>제{d["no"]}회</b> <small>{date(d["ymd"])}</small></a>{balls(d, True)}</li>'
                     for d in reversed(D[-12:]))
    years = {}
    for d in D: years.setdefault(d["ymd"][:4], []).append(d["no"])
    ylist = "".join(f'<h3>{y}년 <small>({len(v)}회)</small></h3><p class="yrlinks">' + "".join(f'<a href="{no}.html">{no}</a>' for no in reversed(v)) + "</p>"
                    for y, v in sorted(years.items(), reverse=True))
    body = f"""<p class="crumbs"><a href="../">처음</a> › 회차 리포트</p>
<section class="card">
  <h1>회차별 분석 리포트</h1>
  <p class="note">제1회부터 제{N}회까지 모든 추첨의 당첨번호·당첨금·번호 특성·추첨 전 기록을 회차마다 한 장으로 정리했습니다. 매주 토요일 추첨 뒤 자동으로 추가됩니다.</p>
  <form class="row" id="go" style="margin-top:12px"><label class="inl">회차 번호 <input type="number" id="goNo" min="1" max="{N}" inputmode="numeric" style="width:100px" placeholder="{N}"></label><button class="primary">이동</button></form>
</section>
<section class="card"><h2>최근 12회</h2><ul class="replist">{recent}</ul></section>
<section class="card"><h2>연도별 전체 목록</h2>{ylist}</section>
<script>document.getElementById("go").onsubmit = e => {{ e.preventDefault(); const n = +document.getElementById("goNo").value; if (n >= 1 && n <= {N}) location.href = n + ".html"; }};</script>"""
    page("report/index.html", "로또 회차별 당첨번호 분석 리포트", f"로또 6/45 제1회~제{N}회 전 회차 당첨번호와 당첨금, 번호 특성 분석 리포트 목록.", body)


# ---------- 통계 대시보드 ----------
def svg_bars(vals, labels, h=180, exp=None, label_every=1, unit="", alt=""):
    """막대그래프 (색은 style.css의 .sv 클래스 → 다크 모드 자동). vals는 숫자 목록"""
    # 그림은 폭에 맞춰 늘고 줄며(높이는 CSS로 고정), 아래 눈금 글자는 그림 밖 HTML이라 휴대폰에서도 작아지지 않음
    W, top = 900, 10
    n = len(vals); bw = W / n; mx = max(max(vals), exp or 0) or 1
    out = [f'<svg class="sv" viewBox="0 0 {W} {h}" role="img" aria-label="{esc(alt)}" preserveAspectRatio="none" style="height:{h * 5 // 6}px">']
    for i, v in enumerate(vals):
        bh = (h - top) * v / mx
        out.append(f'<rect x="{i * bw + bw * .12:.1f}" y="{h - bh:.1f}" width="{bw * .76:.1f}" height="{bh:.1f}"><title>{esc(labels[i])}: {v:,}{unit}</title></rect>')
    if exp:
        y = h - (h - top) * exp / mx
        out.append(f'<line x1="0" x2="{W}" y1="{y:.1f}" y2="{y:.1f}" vector-effect="non-scaling-stroke"/>')
    out.append('</svg><div class="svx" aria-hidden="true">')
    out += [f'<span style="left:{(i + .5) / n * 100:.2f}%">{esc(labels[i])}</span>' for i in range(n) if i % label_every == 0 or i == n - 1]
    out.append("</div>")
    return "".join(out)


CHI_FIX = 44 / 39   # 비복원 추첨 보정 (js/core.js와 같은 값, 이유도 거기)
# ---------- 번호별 인기도 (사람들이 어떤 번호를 많이 사나) ----------
# 많이 팔린 번호가 나온 회차는 5등이 판매량에 비해 많다. 회차별 5등 수를 당첨번호로 회귀해 번호별 인기를 거꾸로 추정한다
def popularity(ds):
    """번호별 로그 인기도 th[1..45] (평균 0). 조합의 인기 배율 = exp(6개 합)"""
    A = [[float(i == j) for j in range(45)] for i in range(45)]; B = [0.0] * 45   # 대각선 1은 수치 안정용(능형 회귀)
    ys = [d["w"][4] / (d["sales"] / 1000 * 182780 / comb(45, 6)) for d in ds]; mu = sum(ys) / len(ys)
    for d, y in zip(ds, ys):
        z = [(k in d["n"]) - 6 / 45 for k in range(1, 46)]
        for i in range(45):
            B[i] += z[i] * (y - mu)
            for j in range(45): A[i][j] += z[i] * z[j]
    for i in range(45):                                   # 가우스 소거 (A가 양의 정부호라 자리 바꿈 불필요)
        for r in range(i + 1, 45):
            f = A[r][i] / A[i][i]; B[r] -= f * B[i]
            for c in range(i, 45): A[r][c] -= f * A[i][c]
    x = [0.0] * 45
    for i in reversed(range(45)): x[i] = (B[i] - sum(A[i][c] * x[c] for c in range(i + 1, 45))) / A[i][i]
    return [0.0] + [b / (3 / 6 - 3 / 39) for b in x]      # 5등은 당첨번호 6개 중 3개(나머지 39개 중 3개)를 고른 게임이라 그만큼 환산


PSRC = [d for d in D if d["no"] >= 262 and d["sales"] and d["w"][4]]
POP = popularity(PSRC)
POPPCT = [t * 39 / 44 * 100 for t in POP]                 # 그 번호가 든 게임이 평균보다 몇 % 많은가


def stats():
    v = f"?v={VER}" if VER else ""
    freq = Counter(k for d in D for k in d["n"])
    bfreq = Counter(d["b"] for d in D)
    E = N * 6 / 45
    chi = CHI_FIX * sum((freq[k] - E) ** 2 / E for k in range(1, 46))
    c50 = Counter(k for d in D[-50:] for k in d["n"])
    last = {k: max(d["no"] for d in D if k in d["n"]) for k in range(1, 46)}
    sold = [d for d in D if d["sales"]]
    won1 = [d for d in D if d["w"][0]]
    top_a = max(won1, key=lambda d: d["a"][0])
    top_w = max(D, key=lambda d: d["w"][0])
    kpi = f"""<div class="kpis">
  <div><small>분석한 회차</small><b>{N:,}회</b></div>
  <div><small>누적 판매액</small><b>{won(sum(d["sales"] for d in sold))}</b></div>
  <div><small>누적 1등 당첨자</small><b>{sum(d["w"][0] for d in D):,}명</b></div>
  <div><small>1등 없던 회차</small><b>{N - len(won1)}회</b></div>
  <div><small>역대 최고 1등 1인당</small><b>{won(top_a["a"][0])}</b><small><a href="report/{top_a["no"]}.html">제{top_a["no"]}회</a></small></div>
  <div><small>1등 최다 배출</small><b>{top_w["w"][0]}명</b><small><a href="report/{top_w["no"]}.html">제{top_w["no"]}회</a></small></div>
</div>"""
    # 기간 선택(전체·최근 100·50·20회) 출현 그래프 — 다른 분석 사이트들의 기본 기능. 그림은 미리 만들어 두고 버튼으로 바꿔 보여 줌
    def period(n):
        ds = D[-n:]; f = Counter(k for d in ds for k in d["n"]); e = len(ds) * 6 / 45
        c = CHI_FIX * sum((f[k] - e) ** 2 / e for k in range(1, 46))
        return (f'<p class="note">점선은 완전히 고르게 나왔을 때의 기대값({e:.1f}회)입니다. 카이제곱 값 {c:.1f} (자유도 44, 5% 기준선 60.5) — '
                + ("기준선 아래라 '고르게 나온 것과 구별되지 않음'." if c < 60.48 else "기준선을 넘음(회차가 적을수록 우연한 쏠림이 커 보입니다).") + "</p>"
                + svg_bars([f[k] for k in range(1, 46)], [str(k) for k in range(1, 46)], exp=e, label_every=4, unit="회", alt=f"최근 {len(ds)}회 번호별 출현 횟수 막대그래프"))
    PER = [("전체", N), ("최근 100회", 100), ("최근 50회", 50), ("최근 20회", 20)]
    fbar = ('<div class="seg" role="group" aria-label="기간 선택">' + "".join(
        f'<button type="button" data-p="{i}" aria-pressed="{str(i == 0).lower()}">{t}</button>' for i, (t, _) in enumerate(PER)) + "</div>"
        + "".join(f'<div class="per" data-p="{i}"{"" if i == 0 else " hidden"}>{period(n)}</div>' for i, (_, n) in enumerate(PER)))
    # 번호별 상세표: 출현 간격(몇 회마다 나왔나) — 평균 간격은 이론상 7.5회
    pos = {k: [i for i, d in enumerate(D) if k in d["n"]] for k in range(1, 46)}
    def gaps(k):
        p = pos[k]; g = [b - a for a, b in zip(p, p[1:])] + [N - 1 - p[-1]]
        return max(g), N - 1 - p[-1]
    nrows = ""
    for k in range(1, 46):
        mg, cur = gaps(k)
        nrows += (f'<tr><td data-v="{k}">{nball(k)}</td><td data-v="{freq[k]}">{freq[k]}</td><td data-v="{c50[k]}">{c50[k]}</td>'
                  f'<td data-v="{cur}">{cur}회</td><td data-v="{N / freq[k]:.2f}">{N / freq[k]:.1f}회</td><td data-v="{mg}">{mg}회</td>'
                  f'<td data-v="{bfreq[k]}">{bfreq[k]}</td></tr>')
    ntable = ('<div class="tblwrap"><table class="rep sortable" id="numTable"><thead><tr>'
              + "".join(f'<th><button type="button">{t}</button></th>' for t in ["번호", "전체", "최근 50회", "미출현", "평균 간격", "최장 간격", "보너스"])
              + f"</tr></thead><tbody>{nrows}</tbody></table></div>")
    # 구간(공 색깔)·끝수·고저 — 실제 vs 이론
    zones = [(1, 10), (11, 20), (21, 30), (31, 40), (41, 45)]
    zc = Counter(next(j for j, (a, b) in enumerate(zones) if a <= k <= b) for d in D for k in d["n"])
    zrows = "".join(f'<tr><td>{ball(a)} {a}~{b}</td><td>{zc[j]:,}회</td><td>{zc[j] / (N * 6) * 100:.1f}%</td><td>{(b - a + 1) / 45 * 100:.1f}%</td></tr>'
                    for j, (a, b) in enumerate(zones))
    ec = Counter(k % 10 for d in D for k in d["n"])
    erows = "".join(f'<tr><td>끝수 {e}</td><td>{ec[e]:,}회</td><td>{ec[e] / (N * 6) * 100:.1f}%</td><td>{sum(1 for k in range(1, 46) if k % 10 == e) / 45 * 100:.1f}%</td></tr>' for e in range(10))
    lo = Counter(sum(k <= 22 for k in d["n"]) for d in D)
    lrows = "".join(f"<tr><td>낮은 수 {k} : 높은 수 {6 - k}</td><td>{lo[k]}회</td><td>{lo[k] / N * 100:.1f}%</td><td>{comb(22, k) * comb(23, 6 - k) / comb(45, 6) * 100:.1f}%</td></tr>" for k in range(7))
    hot = sorted(range(1, 46), key=lambda k: (-c50[k], k))[:8]
    cold = sorted(range(1, 46), key=lambda k: (last[k], k))[:8]
    hotc = "".join(f'<div class="mini">{nball(k)}<span>{c50[k]}회</span></div>' for k in hot)
    coldc = "".join(f'<div class="mini">{nball(k)}<span>{LAST["no"] - last[k]}회째 미출현</span></div>' for k in cold)
    # 연도별
    yrs = {}
    for d in D: yrs.setdefault(d["ymd"][:4], []).append(d)
    yrows, ysales = [], []
    for y, ds in sorted(yrs.items()):
        s = [d for d in ds if d["sales"]]
        w = [d for d in ds if d["w"][0]]
        avg_s = sum(d["sales"] for d in s) // len(s) if s else 0
        ysales.append(avg_s // 10**8)
        yrows.append(f"<tr><td>{y}</td><td>{len(ds)}</td><td>{won(avg_s) if avg_s else '-'}</td>"
                     f"<td>{sum(d['w'][0] for d in ds) / len(ds):.1f}명</td>"
                     f"<td>{won(sum(d['w'][0] * d['a'][0] for d in w) // sum(d['w'][0] for d in w)) if w else '-'}</td></tr>")
    ybar = svg_bars(ysales, [y[2:] for y in sorted(yrs)], h=160, label_every=2, unit="억 원", alt="연도별 회차당 평균 판매액 막대그래프")
    # 합계 분포
    bins = Counter(min(sum(d["n"]) // 20, 12) for d in D)
    blabels = [f"{b * 20}~{b * 20 + 19}" if b < 12 else "240~" for b in range(1, 13)]
    sbar = svg_bars([bins[b] for b in range(1, 13)], blabels, h=160, label_every=2, unit="회", alt="당첨번호 합계 분포 막대그래프")
    # 홀짝
    tot = comb(45, 6)
    odd = Counter(sum(k % 2 for k in d["n"]) for d in D)
    orows = "".join(f"<tr><td>홀 {k} : 짝 {6 - k}</td><td>{odd[k]}회</td><td>{odd[k] / N * 100:.1f}%</td><td>{comb(23, k) * comb(22, 6 - k) / tot * 100:.1f}%</td></tr>" for k in range(7))
    # 연속 번호
    cons = sum(1 for d in D if any(b - a == 1 for a, b in zip(d["n"], d["n"][1:])))
    cons_th = (1 - comb(40, 6) / tot) * 100
    # 함께 나온 쌍
    pairs = Counter((a, b) for d in D for i, a in enumerate(d["n"]) for b in d["n"][i + 1:])
    pexp = N * 30 / 1980
    prow = "".join(f"<tr><td>{ball(a)} {ball(b)}</td><td>{c}회</td></tr>" for (a, b), c in pairs.most_common(10))
    # 세 번호, 이월수, AC값·끝수합 (이론값은 814만 조합을 모두 세어 둔 것)
    trip = Counter(t for d in D for t in combinations(d["n"], 3))
    trow = "".join(f"<tr><td>{' '.join(map(ball, t))}</td><td>{c}회</td></tr>" for t, c in sorted(trip.items(), key=lambda x: (-x[1], x[0]))[:5])
    car = Counter(len(set(a["n"]) & set(b["n"])) for a, b in zip(D, D[1:]))
    crows = "".join(f"<tr><td>{k}개</td><td>{car[k]}회</td><td>{car[k] / (N - 1) * 100:.1f}%</td><td>{comb(6, k) * comb(39, 6 - k) / tot * 100:.1f}%</td></tr>" for k in range(5))
    AC_T = [180, 858, 7873, 26292, 103461, 239998, 823318, 1148170, 2675680, 1609174, 1510056]
    acs = Counter(len({b - a for a, b in combinations(d["n"], 2)}) - 5 for d in D)
    arows = "".join(f"<tr><td>{t}</td><td>{sum(acs[k] for k in ks)}회</td><td>{sum(acs[k] for k in ks) / N * 100:.1f}%</td><td>{sum(AC_T[k] for k in ks) / tot * 100:.1f}%</td></tr>"
                    for t, ks in [("0~5", range(6)), ("6", [6]), ("7", [7]), ("8", [8]), ("9", [9]), ("10", [10])])
    # 1등을 몇 명이 나눠 가졌나: 자동·수동이 발표된 262회부터. 기대 1등 수 = 판매 게임 수 / 814만
    S = [d for d in D if sum(d["way"]) and d["sales"]] + [d for d in D if d["no"] >= 262 and d["sales"] and not d["w"][0]]
    way = [sum(d["way"][j] for d in S) for j in range(3)]
    def crowd(ds):
        e = sum(d["sales"] for d in ds) / 1000 / tot
        return f"<td>{len(ds)}회</td><td>{sum(d['w'][0] for d in ds) / e:.2f}배</td><td>{sum(d['way'][1] for d in ds) / e:.2f}배</td>"
    hi = lambda d: sum(k >= 32 for k in d["n"])
    grows = "".join(f"<tr><td>{t}</td>{crowd([d for d in S if f(d)])}</tr>" for t, f in
                    [("32 이상 0개 (생일 숫자만)", lambda d: hi(d) == 0), ("32 이상 1개", lambda d: hi(d) == 1), ("32 이상 2개", lambda d: hi(d) == 2),
                     ("32 이상 3개", lambda d: hi(d) == 3), ("32 이상 4개 이상", lambda d: hi(d) >= 4), ("전체", lambda d: True)])
    # 인기 번호: 용지 모양 색칠 + 앞 회차로 만든 예측을 뒤 회차 1등 수로 검증
    pcells = "".join(f'<button type="button" data-n="{k}" style="background:rgba({"207,58,48" if POPPCT[k] > 0 else "40,114,191"},{min(abs(POPPCT[k]) / 7, 1) * .42:.2f})" '
                     f'aria-label="{k}번 {POPPCT[k]:+.1f}퍼센트, 기록 보기"><b>{k}</b><small>{POPPCT[k]:+.1f}</small></button>' for k in range(1, 46))
    byp = sorted(range(1, 46), key=lambda k: -POPPCT[k])
    half = len(PSRC) // 2
    th = popularity(PSRC[:half]); late = sorted(PSRC[half:], key=lambda d: sum(th[k] for k in d["n"])); q = len(late) // 3
    vrows = "".join(f'<tr><td>{t}</td><td>{len(g)}회</td><td>{sum(d["w"][0] for d in g) / (sum(d["sales"] for d in g) / 1000 / tot):.2f}배</td></tr>'
                    for t, g in [("덜 팔릴 것으로 본 번호", late[:q]), ("보통", late[q:-q]), ("많이 팔릴 것으로 본 번호", late[-q:])])
    btop = "".join(f'<div class="mini">{ball(k)}<span>{c}회</span></div>' for k, c in sorted(bfreq.items(), key=lambda x: (-x[1], x[0]))[:5])
    body = f"""<p class="crumbs"><a href="./">처음</a> › 통계 대시보드</p>
<section class="card">
  <h1>로또 6/45 통계 대시보드</h1>
  <p class="note">제1회({date(D[0]["ymd"])}) ~ 제{N}회({date(LAST["ymd"])}) 동행복권 공식 발표 기준 · 매주 자동 갱신</p>
  {kpi}
</section>
<section class="card">
  <h2>번호별 출현 횟수</h2>
  {fbar}
</section>
<section class="card">
  <h2>번호별 상세 기록</h2>
  <p class="note"><b>번호(공)를 누르면 그 번호의 전체 기록</b>이 열립니다. 제목을 누르면 그 기준으로 정렬됩니다(한 번 더 누르면 반대로). '미출현'은 마지막으로 나온 뒤 지난 회차 수, '평균 간격'은 몇 회마다 한 번꼴로 나왔는지(이론값 7.5회)입니다. 오래 쉰 번호가 다음에 더 잘 나오지는 않습니다.</p>
  {ntable}
</section>
<section class="card grid2">
  <div><h2>구간(공 색깔)별 출현</h2><table class="rep"><tr><th>구간</th><th>횟수</th><th>실제</th><th>이론</th></tr>{zrows}</table>
  <h2 style="margin-top:16px">낮은 수(1~22) : 높은 수(23~45)</h2><table class="rep"><tr><th>조합</th><th>회차</th><th>실제</th><th>이론</th></tr>{lrows}</table></div>
  <div><h2>끝수(일의 자리)별 출현</h2><table class="rep"><tr><th>끝수</th><th>횟수</th><th>실제</th><th>이론</th></tr>{erows}</table>
  <p class="note">끝수 0은 10·20·30·40 네 개뿐이라 이론값이 낮습니다.</p></div>
</section>
<section class="card grid2">
  <div><h2>최근 50회 많이 나온 번호</h2><p class="note">기대값 {50 * 6 / 45:.1f}회</p>{hotc}</div>
  <div><h2>가장 오래 안 나온 번호</h2><p class="note">제{LAST["no"]}회 기준</p>{coldc}</div>
</section>
<section class="card">
  <h2>연도별 추이</h2>
  <p class="note">연도별 회차당 평균 판매액 (단위: 억 원). 표의 '1등 1인당 평균'은 그해 1등 당첨금을 모두 더해 당첨자 수로 나눈 값(세금 전)입니다.</p>
  {ybar}
  <table class="rep"><tr><th>연도</th><th>회차 수</th><th>회차당 평균 판매액</th><th>회차당 1등 당첨자</th><th>1등 1인당 평균</th></tr>{"".join(reversed(yrows))}</table>
</section>
<section class="card">
  <h2>당첨번호 합계 분포</h2>
  <p class="note">6개 번호의 합. 가운데(120~159)에 몰리는 것은 무작위 추첨에서도 당연한 모양입니다.</p>
  {sbar}
</section>
<section class="card grid2">
  <div><h2>홀짝 비율</h2><table class="rep"><tr><th>조합</th><th>회차</th><th>실제</th><th>이론</th></tr>{orows}</table>
  <p class="note">연속 번호가 1쌍 이상 나온 회차: 실제 {cons / N * 100:.1f}% · 이론 {cons_th:.1f}%</p></div>
  <div><h2>함께 가장 많이 나온 번호 쌍</h2><p class="note">무작위 기대값 {pexp:.1f}회</p><table class="rep">{prow}</table>
  <h2 style="margin-top:16px">함께 많이 나온 세 번호</h2><p class="note">무작위 기대값 {N * 20 / 14190:.1f}회 · 원하는 번호는 <a href="tools.html#pairs">분석 도구</a>에서 조회</p><table class="rep">{trow}</table>
  <h2 style="margin-top:16px">보너스 번호 최다</h2>{btop}</div>
</section>
<section class="card grid2">
  <div><h2>직전 회차와 겹친 개수(이월수)</h2><table class="rep"><tr><th>겹침</th><th>회차</th><th>실제</th><th>이론</th></tr>{crows}</table></div>
  <div><h2>AC값(번호 간격의 다양함)</h2><table class="rep"><tr><th>AC값</th><th>회차</th><th>실제</th><th>이론</th></tr>{arows}</table>
  <p class="note">국내 분석 사이트들이 자주 쓰는 지표입니다. 번호끼리의 차이가 다양할수록 크며 0~10입니다. 'AC 7 이상이 잘 나온다'는 말은 그런 조합이 원래 많기 때문입니다.</p></div>
</section>
<section class="card" id="popnum">
  <h2>사람들이 많이 사는 번호</h2>
  <p class="note">제262회부터 {len(PSRC):,}회의 <b>판매량과 5등 당첨자 수</b>로 거꾸로 계산한 추정값입니다. 많이 팔린 번호가 나온 회차는 당첨자가 그만큼 많습니다. 숫자는 그 번호가 든 게임이 평균보다 몇 % 많이(<b>+ 빨강</b>) 또는 적게(<b>- 파랑</b>) 팔리는지입니다. 번호를 누르면 전체 기록이 열립니다.</p>
  <div class="popgrid">{pcells}</div>
  <div class="grid2"><div><h3>많이 팔리는 번호</h3><div class="pairTop">{"".join(f'<div class="mini">{nball(k)}<span>{POPPCT[k]:+.1f}%</span></div>' for k in byp[:6])}</div></div>
  <div><h3>적게 팔리는 번호</h3><div class="pairTop">{"".join(f'<div class="mini">{nball(k)}<span>{POPPCT[k]:+.1f}%</span></div>' for k in byp[:-7:-1])}</div></div></div>
  <h3>이 추정은 믿을 만한가</h3>
  <p class="note">앞쪽 {half}회만으로 인기도를 만든 뒤, 계산에 쓰지 않은 뒤쪽 {len(late)}회의 <b>실제 1등 수</b>와 비교했습니다. 1배 = 판매량에서 기대되는 1등 수.</p>
  <table class="rep"><tr><th>당첨번호</th><th>회차</th><th>실제 1등</th></tr>{vrows}</table>
  <p class="note" style="color:var(--ink2)">적게 팔리는 번호를 골라도 당첨 <b>확률</b>은 똑같습니다. 다만 1등이 됐을 때 <b>나눌 사람이 줄어</b> 받는 돈이 늘어날 수 있습니다. 내 번호의 인기도는 <a href="tools.html#past">분석 도구</a>에서 보고, 적게 팔리는 번호 위주로 받으려면 <a href="./#pick">번호 받기</a>에서 <b>'덜 나누기형'</b>을 고르세요.</p>
</section>
<section class="card" id="crowd">
  <h2>당첨금을 덜 나누는 조합은 있나</h2>
  <p class="note">제262회부터 {len(S):,}회 기록입니다. 1배 = 그 회차 판매량에서 기대되는 1등 수. 수동 칸은 <b>사람이 직접 고른</b> 1등만 센 값이라 사람들의 취향이 드러납니다. 지금까지 1등은 자동 {way[0]:,} · 수동 {way[1]:,} · 반자동 {way[2]:,}게임입니다.</p>
  <table class="rep"><tr><th>당첨번호 모양</th><th>회차</th><th>1등 전체</th><th>수동 1등</th></tr>{grows}</table>
  <p class="note" style="color:var(--ink2)">큰 번호(32 이상)가 많이 섞일수록 수동 1등이 적은 경향이 있습니다. 생일처럼 작은 숫자를 고르는 사람이 많기 때문으로 보입니다. 당첨 <b>확률</b>은 똑같고, 당첨됐을 때 <b>나눠 가질 사람</b>만 달라집니다. 회차마다 편차가 커서 약한 경향으로만 보세요.</p>
</section>
<section class="card">
  <h2>이 통계를 읽는 법</h2>
  <p class="note" style="color:var(--ink2)">위 모든 수치는 실제 기록이 이론값과 거의 같다는 것을 보여 줍니다. 많이 나온 번호·오래 안 나온 번호는 우연의 결과이며, 다음 회차에 더 잘 나온다는 근거가 아닙니다. 검정 방법은 <a href="method.html">분석 방법론</a>에, 전략별 실제 성적은 <a href="./#statsFold">첫 화면의 검정·백테스트</a>에 있습니다.</p>
</section>
<script>
document.querySelectorAll(".seg button").forEach(b => b.onclick = () => {{
  document.querySelectorAll(".seg button").forEach(x => x.setAttribute("aria-pressed", x === b));
  document.querySelectorAll(".per").forEach(p => p.hidden = p.dataset.p !== b.dataset.p);
}});
document.querySelectorAll("table.sortable th button").forEach((b, i) => b.onclick = () => {{
  const tb = b.closest("table").tBodies[0], th = b.parentNode, asc = th.getAttribute("aria-sort") === "descending";
  th.parentNode.querySelectorAll("th").forEach(x => x.removeAttribute("aria-sort"));
  th.setAttribute("aria-sort", asc ? "ascending" : "descending");
  [...tb.rows].sort((x, y) => (asc ? 1 : -1) * (x.cells[i].dataset.v - y.cells[i].dataset.v) || x.cells[0].dataset.v - y.cells[0].dataset.v).forEach(r => tb.appendChild(r));
}});
</script>
<dialog id="numDlg" class="sheet" aria-labelledby="numHead">
  <div class="picsTop"><b id="numHead"></b><span><button type="button" id="numPrev" aria-label="이전 번호">‹</button><button type="button" id="numNext" aria-label="다음 번호">›</button><button type="button" id="numClose" aria-label="닫기">✕</button></span></div>
  <div id="numBody"></div>
</dialog>
<script src="data.js{v}"></script>
<script src="js/number.js{v}"></script>"""
    page("stats.html", "로또 6/45 통계 대시보드", f"로또 6/45 제1회~제{N}회 번호별 출현 횟수, 연도별 판매액·1등 당첨금, 홀짝·합계 분포, 함께 나온 번호 쌍 통계.", body)


# ---------- 분석 도구 ----------
def tools():
    rec = [d for d in D[-52:] if d["w"][0] and d["sales"]]
    # 최근 1년 등수별 1인당 평균 (받은 사람 수로 가중)
    avg = [sum(d["w"][r] * d["a"][r] for d in rec) // sum(d["w"][r] for d in rec) for r in range(5)]
    nets = [net(a) for a in avg]
    ways, tot = [1, 6, 228, 11115, 182780], comb(45, 6)
    rows = "".join(f"<tr><td>{r + 1}등</td><td>{c}</td><td>{tot / ways[r]:,.0f}분의 1</td><td>{won(avg[r] // 10**4 * 10**4 or avg[r])}</td><td>{won(nets[r] // 10**4 * 10**4 or nets[r])}</td><td>{ways[r] / tot * nets[r]:.0f}원</td></tr>"
                   for r, c in enumerate(["6개", "5개 + 보너스", "5개", "4개", "3개"]))
    ev, evn = (sum(w * a for w, a in zip(ways, x)) / tot for x in (avg, nets))
    v = f"?v={VER}" if VER else ""
    page("tools.html", "로또 분석 도구", "내 번호의 역대 당첨 기록 조회, 함께 나온 번호, 보장 조합기, 세금 뺀 실수령액, 확률과 기대값, 구매 시뮬레이터.", f"""<p class="crumbs"><a href="./">처음</a> › 분석 도구</p>
<section class="card">
  <h1>분석 도구</h1>
  <p class="note">제1회~제{N}회 실제 기록으로 직접 계산해 보는 도구입니다. 입력한 번호는 어디로도 전송되지 않습니다.</p>
  <p class="yrlinks"><a href="#past">역대 성적·인기도</a><a href="#pairs">함께 나온 번호</a><a href="#wheel">보장 조합기</a><a href="#tax">실수령액</a><a href="#odds">확률·기대값</a><a href="#sim">구매 시뮬레이터</a></p>
</section>
<section class="card" id="past">
  <h2>내 번호 역대 성적과 인기도</h2>
  <p class="note">번호를 넣으면 매주 샀을 때 몇 등이 몇 번 됐는지와, <b>남들도 많이 사는 번호인지</b>를 보여 줍니다. 한 줄에 6개씩, 10게임까지.</p>
  <textarea class="toolIn" id="pastIn" rows="4" aria-label="조회할 번호" placeholder="3 11 19 27 35 42"></textarea>
  <p class="row"><button class="primary" id="pastGo" type="button">조회하기</button><button id="pastMine" type="button">최근 뽑은 번호 불러오기</button></p>
  <p class="warn" id="pastErr" role="alert" hidden></p>
  <div id="pastOut" aria-live="polite"></div>
  <p class="note">과거에 많이 맞은 번호라고 다음에 더 잘 맞지는 않습니다.</p>
</section>
<section class="card" id="pairs">
  <h2>함께 나온 번호 찾기</h2>
  <p class="note">번호를 1~4개 누르면 함께 나온 회차와 같이 많이 나온 번호를 보여 줍니다.</p>
  <div class="ngrid" id="pairGrid" role="group" aria-label="번호 고르기"></div>
  <div id="pairOut" aria-live="polite"></div>
</section>
<section class="card" id="wheel">
  <h2>보장 조합기</h2>
  <p class="note">좋아하는 번호 7~12개를 고르면, 그중 일부가 당첨번호일 때 <b>어느 한 줄에는 정해진 개수 이상이 꼭 맞도록</b> 게임을 짭니다. 미국 사이트들이 '휠링'이라고 부르는 방식입니다.</p>
  <div class="ngrid" id="wheelGrid" role="group" aria-label="묶음 번호 고르기"></div>
  <p class="row"><span class="note" id="wheelN"></span><button id="wheelRnd" type="button">아무거나 10개</button></p>
  <p class="row"><label class="inl">보장 <select id="wheelT"><option value="3,4">4개가 들면 한 줄에 3개</option><option value="3,3" selected>3개가 들면 한 줄에 3개</option><option value="4,5">5개가 들면 한 줄에 4개</option><option value="4,4">4개가 들면 한 줄에 4개</option><option value="5,6">6개가 들면 한 줄에 5개</option><option value="6,6">모든 조합 (6개가 들면 1등)</option></select></label>
  <button class="primary" id="wheelGo" type="button" disabled>조합 만들기</button></p>
  <div id="wheelOut" aria-live="polite"></div>
  <p class="note">보장은 <b>당첨번호가 내 묶음 안에 들었을 때만</b> 성립합니다. 같은 게임 수를 무작위로 산 것과 1등 확률·평균 수익은 같습니다. 보장을 지키기 위해 첫 화면의 번호 제외 규칙은 적용하지 않습니다.</p>
</section>
<section class="card" id="tax">
  <h2>세금 빼면 얼마 받나</h2>
  <p class="row"><label class="inl">당첨금 <input type="number" id="taxIn" min="1" inputmode="numeric" style="width:130px" value="{LAST["a"][0] // 10000 or 200000}"> 만 원</label></p>
  <p class="row"><button type="button" data-tax="{avg[0]}">1등 평균</button><button type="button" data-tax="{avg[1]}">2등 평균</button><button type="button" data-tax="{avg[2]}">3등 평균</button></p>
  <div id="taxOut" aria-live="polite"></div>
  <p class="note">200만 원까지는 세금이 없습니다. 넘으면 3억 원까지 22%, 3억 원 초과분은 33%(지방소득세 포함)로 계산한 참고값이며, 실제 금액은 지급처에서 확인하세요.</p>
</section>
<section class="card" id="odds">
  <h2>확률과 기대값</h2>
  <p class="note">당첨금은 최근 1년 1인당 평균입니다. 기대값은 1,000원짜리 한 게임이 평균적으로 돌려주는 돈입니다.</p>
  <div class="tblwrap" tabindex="0" role="region" aria-label="옆으로 밀어 보는 표"><table class="rep"><tr><th>등수</th><th>조건</th><th>확률</th><th>평균 당첨금</th><th>세후</th><th>기대값</th></tr>{rows}</table></div>
  <p class="note" style="color:var(--ink2)">한 게임 1,000원의 기대값은 세금 전 <b>약 {ev:.0f}원</b>, 세금 뒤 <b>약 {evn:.0f}원</b>입니다. 어떤 번호를 골라도 당첨 확률은 같습니다.</p>
</section>
<section class="card" id="sim">
  <h2>구매 시뮬레이터</h2>
  <p class="note">꾸준히 샀을 때 어떤 일이 생기는지 실제 확률과 최근 1년 평균 당첨금(세후)으로 추첨해 봅니다.</p>
  <p class="row"><label class="inl">매주 <select id="simG"><option>1</option><option selected>5</option><option>10</option></select> 게임</label><label class="inl"><select id="simY"><option>1</option><option selected>10</option><option>30</option></select> 년 동안</label><button class="primary" id="simGo" type="button">사 보기</button></p>
  <div id="simOut" aria-live="polite"></div>
</section>
<script>window.TOOLS = {json.dumps({"net": nets, "pop": [round(t, 4) for t in POP]}, separators=(",", ":"))};</script>
<script src="data.js{v}"></script>
<script src="js/tools.js{v}"></script>""")


# ---------- 소개·방법론·약관·개인정보 ----------
def doc_pages():
    page("about.html", "서비스 소개", "로분소는 동행복권 로또 6/45 전 회차 데이터를 정직하게 분석하는 독립 데이터 분석 서비스입니다.", f"""
<p class="crumbs"><a href="./">처음</a> › 서비스 소개</p>
<article class="card doc">
<h1>서비스 소개</h1>
<p class="lead">로분소(로또 6/45 데이터 분석소)는 동행복권이 발표한 로또 6/45 전 회차 당첨번호를 분석하고, 그 결과를 <b>있는 그대로</b> 보여 주는 독립 데이터 분석 서비스입니다.</p>
<h2>우리가 지키는 원칙</h2>
<ol>
<li><b>정직한 분석</b> — 어떤 분석·전략도 1등 확률({ODDS})을 높이지 않습니다. 전략마다 과거 성적(백테스트)을 공개하고, 결과가 나빠도 숨기지 않습니다.</li>
<li><b>검증 가능한 데이터</b> — 모든 수치는 동행복권 공식 발표에서 자동으로 받아 계산합니다. 분석 코드는 <a href="{REPO}" rel="noopener" target="_blank">공개 저장소</a>에서 누구나 확인할 수 있습니다.</li>
<li><b>개인정보 최소화</b> — 회원가입·로그인이 없고, 입력한 정보는 이용자 기기에만 저장됩니다. 자세한 내용은 <a href="privacy.html">개인정보처리방침</a>을 보세요.</li>
<li><b>무료</b> — 모든 기능을 무료로 제공하며 복권을 판매하거나 대신 구매하지 않습니다.</li>
</ol>
<h2>제공하는 것</h2>
<div class="kpis">
<div><small>분석 범위</small><b>제1회~제{N}회</b></div>
<div><small>번호 전략</small><b>15가지</b></div>
<div><small>회차별 리포트</small><b>{N:,}건</b></div>
<div><small>갱신</small><b>매주 자동</b></div>
</div>
<ul>
<li><a href="./#pick">번호 받기</a> — 통계·AI 모델·재미용 전략으로 다음 회차 번호 조합을 만듭니다. 사람들이 많이 고르는 조합을 피해 당첨 시 나눠 가질 가능성을 줄입니다.</li>
<li><a href="./#checkCard">당첨 확인</a> — 뽑은 번호나 붙여 넣은 번호를 회차 결과와 맞춰 봅니다.</li>
<li><a href="./#buyCard">내 구매 기록</a> — 산 번호를 기록(용지 QR 사진 가능)해 두면 추첨 뒤 자동으로 당첨을 확인하고, 쓴 돈과 당첨금을 합쳐 보여 줍니다.</li>
<li><a href="report/">회차 리포트</a> — 회차마다 당첨번호·당첨금·번호 특성·추첨 전 기록을 정리합니다.</li>
<li><a href="stats.html">통계 대시보드</a> — 전 회차 통계를 한 화면에서 봅니다.</li>
<li><a href="tools.html">분석 도구</a> — 내 번호의 역대 성적, 함께 나온 번호, 보장 조합기, 실수령액, 구매 시뮬레이터.</li>
<li><a href="./#statsFold">검정·백테스트</a> — 추첨이 공정한지, 전략이 실제로 맞혔는지 검증합니다.</li>
</ul>
<h2>운영 정보</h2>
<p>로분소는 개인이 운영하는 비영리 분석 서비스이며 동행복권·기획재정부 복권위원회와 관계가 없습니다. 당첨 여부는 반드시 복권 용지 또는 동행복권 공식 사이트에서 확인하세요.</p>
<p>문의·오류 제보: <a href="{REPO}/issues" rel="noopener" target="_blank">저장소 문의 게시판</a></p>
<p class="note">이 서비스는 만 19세 이상을 대상으로 합니다. 복권은 소액으로 즐기세요. 도박 문제로 어려움이 있다면 한국도박문제예방치유원(국번 없이 1336)에서 무료 상담을 받을 수 있습니다.</p>
</article>""")

    page("method.html", "분석 방법론", "로분소의 데이터 수집, 통계 검정, 백테스트, 딥러닝 모델, 번호 제외 규칙을 설명합니다.", f"""
<p class="crumbs"><a href="./">처음</a> › 분석 방법론</p>
<article class="card doc">
<h1>분석 방법론</h1>
<p class="lead">로분소의 모든 숫자가 어디서 와서 어떻게 계산되는지 설명합니다. 결론부터 말하면 <b>지금까지의 모든 검정에서 로또 추첨은 무작위와 구별되지 않았고, 어떤 전략도 무작위보다 낫지 않았습니다.</b></p>

<h2>1. 데이터 수집</h2>
<ul>
<li>출처: 동행복권 공식 발표 (당첨번호, 보너스, 등수별 당첨자 수·당첨금, 총 판매액, 1등 자동·수동 게임 수).</li>
<li>갱신: 매주 토요일 추첨 뒤 새 회차가 발표될 때까지 1분마다 자동 확인하고, 일·월요일 오전에 다시 확인합니다. 당첨금이 발표 전이면 다음 확인 때 채웁니다.</li>
<li>점검: 회차가 빠짐없이 이어지는지, 번호가 1~45 범위의 서로 다른 6개인지, 추첨 간격이 7일인지 자동으로 검사합니다.</li>
</ul>

<h2>2. 통계 검정 — 추첨은 공정한가</h2>
<ul>
<li><b>카이제곱 적합도 검정</b>: 번호 45개의 역대 출현 횟수가 고르게 나온 것과 다른지 봅니다 (자유도 44). 한 회차에서 같은 번호가 두 번 나올 수 없어 표준 공식은 값이 작게 나오므로 44/39를 곱해 보정합니다. p값이 0.05보다 작으면 '차이 있음'으로 봅니다.</li>
<li><b>구조 검정</b>: 직전 회차와 겹치는 개수(이월수), 번호 합계, 연속번호 비율이 이론값에서 표준편차의 3배 넘게 벗어나는지, 가장 자주 함께 나온 두 번호의 횟수가 무작위 모의실험 40번의 범위 안인지 봅니다.</li>
<li>여러 검정을 동시에 하면 공정한 추첨이어도 우연히 하나쯤 '차이 있음'이 나올 수 있습니다.</li>
</ul>

<h2>3. 백테스트 — 전략은 실제로 맞혔나</h2>
<ul>
<li>제101회부터 최신 회차까지, 매 회차 <b>그 회차 이전 데이터만</b> 써서 각 전략으로 번호를 뽑고 실제 결과와 비교합니다 (미래 데이터가 섞이지 않게 함). 사이트를 새로 공개할 때마다, 뒤 회차 당첨번호를 가짜로 바꿔도 그 전 회차의 성적이 그대로인지 자동으로 시험합니다.</li>
<li>지표: 게임당 평균 일치 개수(무작위 기대값 0.8개), 3개 이상 일치 비율(무작위 약 2.38%).</li>
<li>유의성: 같은 회차의 게임끼리는 서로 독립이 아니므로, 회차별 일치 합계의 실제 분산으로 z 점수를 계산합니다. |z| &lt; 2이면 '무작위와 차이 없음'입니다.</li>
</ul>

<h2>4. 딥러닝(LSTM) 모델</h2>
<ul>
<li>최근 회차들의 번호 출현 패턴을 입력으로 다음 회차 번호별 출현 확률을 예측합니다. 시작값만 다른 모델 5개의 평균(앙상블)을 씁니다.</li>
<li>예측 기록: 50회마다 그때까지의 데이터로만 다시 학습해 제101회부터 회차별 예측을 남기고, 다른 전략과 똑같이 백테스트합니다.</li>
<li>보정: 모델이 낸 확률과 실제 출현율을 비교해 확률을 보정합니다. 지금까지의 보정 결과 모델의 예측력은 균일 확률(13.3%)과 구별되지 않아, 화면에는 보정된 확률을 크게 표시합니다.</li>
</ul>

<h2>5. 번호 제외 규칙</h2>
<p>당첨 확률은 어떤 조합이든 같지만, 많은 사람이 고르는 조합은 당첨되면 나눠 가질 사람이 많습니다. 그래서 모든 전략은 아래 조합을 피합니다.</p>
<ul>
<li>32 이상 번호가 1개 이하인 조합(생일 숫자 위주), 3개 연속 번호, 등차수열, 한두 구간에 몰린 조합</li>
<li>합계가 역대 하위·상위 10% 밖, 역대 1등 조합 그대로</li>
<li>합성수 5개 이상, 공 색상 5가지 모두, 소수 0개 또는 5개 이상</li>
<li>용지 가로줄 한 줄에 4개 이상 또는 6개가 모두 다른 줄, 세로줄 한 줄에 4개 이상</li>
<li>3의 배수 5개 이상, 5의 배수 4개 이상, 직전 회차와 3개 이상 겹침</li>
</ul>
<p>번호 뽑기에서 고정수(꼭 넣을 번호)와 제외수(뺄 번호)를 정하면, 전략이 고른 번호 중 제외수를 빼고 고정수를 넣은 뒤 같은 규칙을 적용합니다. 1등 확률은 달라지지 않습니다.</p>
<p>여러 게임을 뽑을 때는 기본으로 게임끼리 3개 이상 겹치지 않게 넓게 퍼뜨립니다. 게임 전략으로 '모아서 뽑기'를 고르면 다른 게임과 상관없이 무작위로 10~15개 묶음을 만들고, 모아서 뽑기를 고른 게임들을 모두 그 안에서 고릅니다(서로 4개까지 겹침). 어느 쪽이든 한 줄의 1등 확률은 같고, 맞는 모양(여러 줄에 흩어짐 ↔ 한 줄에 몰림)만 달라집니다. 첫 화면에서 두 방식을 지난 회차로 비교한 모의 실험 결과를 볼 수 있습니다.</p>

<h2>6. 분석 도구</h2>
<ul>
<li><b>보장 조합기</b>: 고른 번호 묶음에서 나올 수 있는 모든 경우를 검사해 보장이 성립하는 게임을 만듭니다. 게임 수는 적게 줄이지만 이론상 최소라고 보장하지는 않습니다.</li>
<li><b>기대값·시뮬레이터</b>: 등수별 정확한 확률과 최근 52회 1인당 평균 당첨금을 씁니다.</li>
<li><b>나눠 갖는 정도</b>: 회차별 판매 게임 수를 {ODDS.split("분")[0]}으로 나눈 기대 1등 수와 실제 1등 수를 비교합니다.</li>
</ul>

<h2>7. 번호별 인기도</h2>
<p>복권 회사는 번호별 판매량을 공개하지 않습니다. 대신 회차별 5등 당첨자 수를 판매량에서 기대되는 수로 나누고, 이를 당첨번호 6개로 회귀(능형 회귀)해 번호마다 얼마나 더 팔리는지 추정합니다. 앞쪽 절반 회차로 만든 추정이 뒤쪽 절반의 실제 1등 수와도 맞는지 <a href="stats.html#popnum">통계 화면</a>에서 매주 다시 확인해 공개합니다. 번호를 하나씩 더한 값이라 1-2-3-4-5-6이나 용지 한 줄 같은 <b>무늬의 인기</b>는 담지 못해, 분석 도구에서 따로 경고합니다. 당첨 확률과는 관계가 없습니다.</p>
<p>번호 전략 '덜 나누기형'은 이 인기도가 낮은 번호에 가중치를 둡니다. 제외 규칙까지 지키며 3,000게임을 뽑아 보면 평균 인기도가 약 0.90배(완전 무작위는 1.00배)입니다. 백테스트에서는 회차마다 그 이전 기록만으로 인기도를 다시 추정하며, 맞힌 개수는 다른 전략처럼 무작위와 차이가 없어야 정상입니다.</p>
<h2>8. 재미용 기능</h2>
<p>사주 오행형, 만세력형, 유명인사주형, 별자리형, 점성술형과 '이번 주 화제의 전략 TOP3'는 <b>통계적 근거가 없는 오락 기능</b>입니다. 백테스트 성적은 똑같이 공개합니다.</p>

<h2>9. 한계</h2>
<p>로또는 매 회차 독립된 무작위 추첨입니다. 과거 기록은 다음 번호를 알려 주지 않습니다. 로분소가 줄 수 있는 실제 이점은 '다른 사람과 덜 겹치는 조합'뿐입니다.</p>
<p class="note">분석 코드 전체: <a href="{REPO}" rel="noopener" target="_blank">공개 저장소</a></p>
</article>""")

    page("terms.html", "이용약관", "로분소 이용약관", f"""
<p class="crumbs"><a href="./">처음</a> › 이용약관</p>
<article class="card doc">
<h1>이용약관</h1>
<p class="note">시행일: {TODAY_RULES}</p>
<h2>제1조 (목적)</h2><p>이 약관은 로분소(이하 '서비스')가 제공하는 로또 6/45 데이터 분석 정보의 이용 조건을 정합니다.</p>
<h2>제2조 (서비스의 성격)</h2>
<ol><li>서비스는 공개된 당첨 기록을 분석한 정보와 번호 조합을 <b>참고·오락 목적</b>으로 무료 제공합니다.</li>
<li>서비스는 복권을 판매·대리 구매하지 않으며, 당첨을 보장하거나 당첨 확률을 높인다고 약속하지 않습니다.</li>
<li>서비스는 동행복권 및 복권위원회와 관계가 없습니다.</li></ol>
<h2>제3조 (이용자)</h2><p>복권은 만 19세 이상만 구매할 수 있습니다. 이용자는 본인의 판단과 책임으로 복권을 구매합니다.</p>
<h2>제4조 (정보의 정확성)</h2>
<ol><li>당첨번호·당첨금은 동행복권 발표를 자동으로 받아 표시하나, 반영이 늦거나 오류가 있을 수 있습니다.</li>
<li>실제 당첨 여부와 당첨금은 반드시 복권 용지와 동행복권 공식 사이트에서 확인해야 합니다.</li></ol>
<h2>제5조 (책임의 한계)</h2><p>서비스는 제공한 정보·번호 조합을 이용해 생긴 복권 구매 결과, 금전적 손실에 대해 책임지지 않습니다. 다만 서비스의 고의 또는 중대한 과실로 인한 손해는 관련 법령에 따릅니다.</p>
<h2>제6조 (금지 행위)</h2><p>서비스 화면·자료를 '당첨 보장', '적중률 ○○%' 등 사실과 다른 광고에 쓰는 행위를 금지합니다.</p>
<h2>제7조 (변경)</h2><p>약관이 바뀌면 이 페이지에 시행일과 함께 게시합니다.</p>
</article>""")

    page("privacy.html", "개인정보처리방침", "로분소 개인정보처리방침 — 회원가입 없음, 입력 정보는 이용자 기기에만 저장", f"""
<p class="crumbs"><a href="./">처음</a> › 개인정보처리방침</p>
<article class="card doc">
<h1>개인정보처리방침</h1>
<p class="note">시행일: {TODAY_RULES}</p>
<p class="lead">로분소는 <b>개인정보를 수집하거나 서버로 보내지 않습니다.</b> 회원가입·로그인·광고·방문 분석 도구가 없습니다.</p>
<h2>1. 이용자 기기에만 저장되는 정보</h2>
<p>아래 정보는 이용자 브라우저의 저장 공간(localStorage)에만 남고, 로분소를 포함한 누구에게도 전송되지 않습니다. 브라우저의 사이트 데이터 삭제로 언제든 지울 수 있습니다.</p>
<table class="rep"><tr><th>항목</th><th>용도</th></tr>
<tr><td>생년월일·태어난 시간·이름(선택)</td><td>사주·별자리 전략 계산 (입력한 경우만)</td></tr>
<tr><td>내 사주 목록</td><td>가족·친구 사주 불러오기 (입력한 경우만)</td></tr>
<tr><td>최근 뽑은 번호(최대 20개)</td><td>당첨 확인 때 불러오기</td></tr>
<tr><td>내 구매 기록(회차·번호, 최대 500건)</td><td>추첨 뒤 자동 당첨 확인, 쓴 돈·당첨금 합계 (직접 기록한 경우만). 화면에서 하나씩 지울 수 있음. 백업 안내를 위해 마지막으로 내보낸 시각도 함께 저장</td></tr>
<tr><td>바탕 밝게·어둡게 선택</td><td>다음 방문 때 같은 바탕으로 보이기</td></tr>
<tr><td>계산 결과 저장본</td><td>백테스트·시뮬레이션 결과를 다시 계산하지 않기 위한 저장</td></tr>
</table>
<p>용지 QR 사진은 기기 안에서 번호를 읽는 데만 쓰고, 저장하거나 전송하지 않습니다.</p>
<h2>2. 외부 서비스</h2>
<ul>
<li><b>GitHub Pages</b>(사이트 호스팅): 웹사이트를 보내 주는 과정에서 GitHub가 접속 기록(IP 주소 등)을 보안 목적으로 처리할 수 있습니다. GitHub의 개인정보 정책을 따릅니다.</li>
<li><b>jsDelivr</b>(글꼴·만세력 계산·QR 읽기 파일 전송): 파일을 받을 때 일반적인 접속 정보가 전달됩니다. 입력한 생년월일과 용지 사진은 전달되지 않습니다.</li>
</ul>
<h2>3. 쿠키</h2><p>쿠키를 쓰지 않습니다.</p>
<h2>4. 만 14세 미만</h2><p>서비스는 만 19세 이상을 대상으로 하며, 만 14세 미만의 정보를 수집하지 않습니다.</p>
<h2>5. 문의</h2><p><a href="{REPO}/issues" rel="noopener" target="_blank">저장소 문의 게시판</a>으로 연락할 수 있습니다.</p>
</article>""")


def not_found():
    """없는 주소로 들어왔을 때 GitHub Pages가 보여 주는 화면. 어느 깊이의 주소에서든 링크가 맞도록 <base>를 넣음"""
    page("404.html", "페이지를 찾을 수 없어요", "요청한 페이지가 없습니다.", f"""<section class="card">
  <h1>페이지를 찾을 수 없어요</h1>
  <p class="note">주소가 잘못됐거나 아직 추첨하지 않은 회차입니다. 회차 리포트는 제1회부터 제{N}회까지 있습니다.</p>
  <p class="row"><a class="btn primary" href="./">처음으로</a><a class="btn" href="report/">회차 리포트 목록</a></p>
</section>""", '<meta name="robots" content="noindex">')
    p = os.path.join(OUT, "404.html")
    s = open(p, encoding="utf-8").read().replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/luckylab/">', 1)
    with open(p, "w", encoding="utf-8", newline="\n") as f: f.write(s)


def sitemap():
    urls = [("", "daily", "1.0"), ("report/", "weekly", "0.8"), ("stats.html", "weekly", "0.8"), ("tools.html", "weekly", "0.8"), ("method.html", "monthly", "0.6"),
            ("about.html", "monthly", "0.5"), ("terms.html", "yearly", "0.2"), ("privacy.html", "yearly", "0.2")]
    urls += [(f"report/{d['no']}.html", "yearly", "0.5") for d in reversed(D)]
    # 갱신 날짜: 리포트는 추첨일, 매주 바뀌는 네 화면은 최신 추첨일 (문서 화면은 날짜를 알 수 없어 넣지 않음)
    day = {f"report/{d['no']}.html": d["ymd"] for d in D} | dict.fromkeys(["", "report/", "stats.html", "tools.html"], LAST["ymd"])
    lm = lambda u: f"<lastmod>{day[u][:4]}-{day[u][4:6]}-{day[u][6:]}</lastmod>" if u in day else ""
    body = "".join(f"<url><loc>{SITE}{u}</loc>{lm(u)}<changefreq>{c}</changefreq><priority>{p}</priority></url>\n" for u, c, p in urls)
    with open(os.path.join(OUT, "sitemap.xml"), "w", encoding="utf-8", newline="\n") as f:
        f.write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{body}</urlset>\n')


if __name__ == "__main__":
    reports(); report_index(); stats(); tools(); doc_pages(); not_found(); sitemap()
    # 자체 점검: 최신 회차 리포트에 당첨번호가 들어갔는지
    s = open(os.path.join(OUT, f"report/{N}.html"), encoding="utf-8").read()
    assert all(f">{k}</span>" in s for k in LAST["n"]) and f"제{N}회" in s, "최신 회차 리포트 이상"
    print(f"페이지 생성 완료: 리포트 {N}건 + 목록·통계·소개·방법론·약관·개인정보·sitemap → {OUT}")
