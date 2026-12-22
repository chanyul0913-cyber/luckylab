"""동행복권 로또6/45 전 회차 당첨정보 수집 -> lotto645.csv
사용: python fetch_lotto.py   (기존 CSV가 있으면 이어서 받음)
"""
import csv, json, os, time, urllib.request

URL = "https://www.dhlottery.co.kr/lt645/selectPstLt645InfoNew.do?srchDir=center&srchLtEpsd={}"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "lotto645.csv")
COLS = ["ltEpsd", "ltRflYmd", "tm1WnNo", "tm2WnNo", "tm3WnNo", "tm4WnNo", "tm5WnNo", "tm6WnNo", "bnsWnNo",
        "rnk1WnNope", "rnk1WnAmt", "rnk2WnNope", "rnk2WnAmt", "rnk3WnNope", "rnk3WnAmt",
        "rnk4WnNope", "rnk4WnAmt", "rnk5WnNope", "rnk5WnAmt", "sumWnNope", "wholEpsdSumNtslAmt",
        "winType1", "winType2", "winType3"]
# 판매액은 wholEpsdSumNtslAmt. rlvtEpsdSumNtslAmt는 261회부터 당첨금 총액(판매액의 약 절반)이라 쓰면 안 됨 (2026-12-22 고침)
HDR = ["회차", "추첨일", "번호1", "번호2", "번호3", "번호4", "번호5", "번호6", "보너스",
       "1등당첨자수", "1등당첨금", "2등당첨자수", "2등당첨금", "3등당첨자수", "3등당첨금",
       "4등당첨자수", "4등당첨금", "5등당첨자수", "5등당첨금", "총당첨자수", "총판매액",
       "1등자동", "1등수동", "1등반자동"]  # 자동·수동 구분은 262회부터만 발표(그 전은 0)


def fetch(epsd):
    req = urllib.request.Request(URL.format(epsd), headers={
        "User-Agent": "Mozilla/5.0", "X-Requested-With": "XMLHttpRequest",
        "Referer": "https://www.dhlottery.co.kr/lt645/result"})
    for attempt in range(3):  # 잠깐의 연결 끊김·서버 지연으로 실행 전체가 실패하지 않게 최대 3번 시도
        try:
            with urllib.request.urlopen(req, timeout=20) as r:
                return json.load(r)["data"]["list"] or []
        except (OSError, ValueError) as e:  # 네트워크 오류·이상한 응답(JSON 아님)
            if attempt == 2:
                raise
            print(f"{epsd}회 요청 실패({e}) — {5 * (attempt + 1)}초 뒤 다시 시도")
            time.sleep(5 * (attempt + 1))


def ready(d):  # 추첨 직후 번호가 빈칸인 회차가 먼저 올라오면 아직 없는 것으로 봄 (저장하면 아래 검증에서 멈춰 배포까지 막힘)
    n = [int(d[c] or 0) for c in COLS[2:9]]
    return min(n) >= 1 and len(set(n)) == 7


rows = {}
if os.path.exists(OUT):
    with open(OUT, encoding="utf-8-sig") as f:
        for r in csv.reader(f):
            if r and r[0].isdigit():
                rows[int(r[0])] = r

epsd = max(rows, default=0) + 1
while True:
    try:
        got = [d for d in fetch(epsd) if int(d["ltEpsd"]) not in rows and ready(d)]
    except (OSError, ValueError) as e:
        # 동행복권 서버가 응답하지 않아도 배포(화면 수정 반영)는 계속되게, 있는 데이터로 마무리.
        # 오래 이어지면 화면의 '반영이 늦어지고 있어요' 안내(DATA_STALE)가 알려 줌
        if not rows:
            raise
        print(f"::warning::동행복권 서버 응답 없음({e}) — 기존 {max(rows)}회까지 데이터로 진행")
        break
    if not got:
        break  # 서버가 더 이상 새 회차를 주지 않음 = 최신 회차까지 수집 완료
    for d in got:
        rows[int(d["ltEpsd"])] = [d[c] or 0 for c in COLS]
    print(f"{min(rows)}~{max(rows)}회 ({len(rows)}건)")
    epsd = max(rows) + 1
    time.sleep(0.5)  # 서버 부담 줄이기

# 추첨 직후에 받으면 당첨금 발표 전이라 판매액·당첨자 수가 0으로 옴 → 그런 회차는 다시 받아 채움
# (1등 자동·수동 게임 수가 늦게 채워지는 경우도 함께)
def pending(r):
    r = [int(x) for x in r]
    return not r[19] or not r[20] or (r[0] >= 262 and r[9] and not sum(r[21:24]))


for k in [k for k in sorted(rows) if pending(rows[k])]:
    try:
        ds = fetch(k)
    except (OSError, ValueError) as e:
        print(f"::warning::{k}회 당첨금 정보를 못 받음({e}) — 다음 실행 때 다시 시도"); continue
    for d in ds:
        if int(d["ltEpsd"]) == k and int(d["sumWnNope"] or 0) > 0:
            rows[k] = [d[c] or 0 for c in COLS]
            print(f"{k}회 당첨금 정보 채움")
    time.sleep(0.5)

with open(OUT, "w", newline="", encoding="utf-8-sig") as f:
    w = csv.writer(f)
    w.writerow(HDR)
    for k in sorted(rows):
        w.writerow(rows[k])

# 자체 검증: 회차 연속, 번호 범위·중복, 오름차순, 보너스 비중복
ks = sorted(rows)
assert ks == list(range(1, ks[-1] + 1)), "누락된 회차 있음"
for k in ks:
    n = [int(x) for x in rows[k][2:8]]
    b = int(rows[k][8])
    assert all(1 <= x <= 45 for x in n + [b]) and len(set(n + [b])) == 7, f"{k}회 번호 이상"
    assert n == sorted(n), f"{k}회 정렬 이상"
print(f"완료: 1~{ks[-1]}회, {len(ks)}건 -> {OUT}")

# 웹 분석소(index.html)용: file://로 열어도 되도록 JSON이 아닌 JS로 저장
# [회차, 추첨일, 번호1~6, 보너스, 1등 당첨자수, 1등 당첨금, 총판매액(0이면 당첨금 집계 전), 2등 당첨자수, 2등 당첨금, 3등 당첨자수, 3등 당첨금, 1등 자동·수동·반자동 게임 수, (없거나 0이면 5만·5천 원) 4등 금액, 5등 금액, (262회부터) 5등 당첨자 수]
# (뒤에 붙여서 기존 칸 위치는 그대로 — 당첨 확인 기능이 2·3등 1인당 금액을 씀)
def low(r):  # 4·5등 금액: 지금과 다른 회차(1~400회)만 뒤에 붙임. 없으면 화면이 5만 원·5천 원으로 봄
    a = [int(r[16]), int(r[18])]
    a = a if all(a) and a != [50000, 5000] else []
    return (a or [0, 0]) + [int(r[17])] if int(r[0]) >= 262 else a   # 5등 수: 번호별 인기도(popFit) 계산용


data = [[int(rows[k][0]), str(rows[k][1])] + [int(x) for x in rows[k][2:11]] + [int(rows[k][20])] + [int(x) for x in rows[k][11:15] + rows[k][21:24]] + low(rows[k]) for k in ks]
with open(os.path.join(os.path.dirname(OUT), "data.js"), "w", encoding="utf-8") as f:
    f.write("window.LOTTO=" + json.dumps(data, separators=(",", ":")) + ";\n")
print("data.js 갱신")
