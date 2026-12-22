"""토요일 추첨 지킴이: 미리 켜져 기다리다가 동행복권에 새 회차가 뜨면 배포(update.yml)를 바로 시킨다.
GitHub 예약 실행은 몇 시간씩 밀리기도 해서(1255회: 밤 8:45 예약이 새벽 1:03에 실행) 낮에 미리 켜 둔다.
사용: python wait_draw.py   (GitHub Actions watch.yml에서 실행) / python wait_draw.py --test   (가짜 시계로 자가 점검)
"""
import csv, json, subprocess, sys, time, urllib.request
from datetime import datetime, timedelta, timezone

URL = "https://www.dhlottery.co.kr/lt645/selectPstLt645InfoNew.do?srchDir=center&srchLtEpsd={}"
SITE = "https://chanyul0913-cyber.github.io/luckylab/"
LIMIT = 5.6 * 3600   # GitHub 작업 하나는 최대 6시간
EVERY = 60           # 추첨 뒤 확인 간격(초)


def state(no):
    """0 = 아직 없음, 1 = 번호만 나옴(당첨금 집계 중), 2 = 당첨금까지 나옴"""
    req = urllib.request.Request(URL.format(no), headers={
        "User-Agent": "Mozilla/5.0", "X-Requested-With": "XMLHttpRequest", "Referer": "https://www.dhlottery.co.kr/lt645/result"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            for d in json.load(r)["data"]["list"] or []:
                if int(d["ltEpsd"]) == no and int(d["tm1WnNo"] or 0) > 0:   # 번호가 빈칸이면 아직 발표 전
                    return 2 if int(d["sumWnNope"] or 0) > 0 else 1
    except (OSError, ValueError, KeyError, TypeError) as e:
        print(f"확인 실패({e}) — 잠시 뒤 다시", flush=True)
    return 0


def live(no):
    """공개된 사이트가 가진 상태(state와 같은 0·1·2). 확인 못 하면 None"""
    try:
        with urllib.request.urlopen(f"{SITE}data.js?chk={int(time.time())}", timeout=20) as r:
            row = json.loads(r.read().decode().removeprefix("window.LOTTO=").rstrip().rstrip(";"))[-1]
        return 0 if row[0] < no else 2 if row[9] or row[12] or row[14] else 1
    except (OSError, ValueError, IndexError) as e:
        print(f"공개 사이트 확인 실패({e})", flush=True)


def deploy():
    r = subprocess.run(["gh", "workflow", "run", "update.yml", "--ref", "main"], capture_output=True, text=True)
    if r.returncode: print(f"::warning::배포를 시키지 못함: {r.stderr.strip()}", flush=True)


def watch(no, draw, now, sleep, state, live, deploy):
    """no회(추첨 시각 draw)가 공개 사이트에 당첨금까지 올라갈 때까지 지켜봄. 배포를 시킨 횟수를 돌려줌"""
    end = now() + timedelta(seconds=LIMIT); done = 0
    if draw > end:
        print(f"제{no}회 추첨({draw:%m-%d %H:%M} UTC)까지 너무 많이 남아 끝냄"); return 0
    if draw > now():
        print(f"제{no}회 추첨까지 기다림: {draw - now()}", flush=True)
        sleep((draw - now()).total_seconds())
    while now() < end and done < 8:   # 8번 시켜도 안 되면 다른 문제이므로 그만둠
        s = state(no); v = live(no) if s else 0
        if v is not None and s > v:
            print(f"{now():%H:%M:%S} UTC 제{no}회 {'당첨금까지' if s == 2 else '당첨번호'} 발표됨 — 배포 시작", flush=True)
            deploy(); done += 1; sleep(240)   # 배포가 끝날 시간을 주고, 공개 사이트에 올라갔는지 다시 확인
        elif s == 2 and v == 2:
            print(f"제{no}회가 공개 사이트에 있음 — 끝"); return done
        else:
            sleep(EVERY)
    print(f"::warning::제{no}회를 공개 사이트에서 확인하지 못하고 끝냄 (배포 {done}번 시킴)")
    return done


def test():
    t0 = datetime(2026, 12, 26, 11, 35, tzinfo=timezone.utc)
    def run(start, num_at, prize_at, fail=0, already=0):   # 추첨 기준 분: 시작, 번호 발표, 당첨금 발표 / 실패할 배포 횟수 / 이미 공개된 상태
        c = [t0 + timedelta(minutes=start)]; out = []; pub = [already]
        def mins(): return (c[0] - t0).total_seconds() / 60
        def slp(s): c[0] += timedelta(seconds=s)
        def st(no): return 2 if mins() >= prize_at else 1 if mins() >= num_at else 0
        def dep():
            out.append(round(mins()))
            if len(out) > fail: pub[0] = st(0)
        watch(1256, t0, lambda: c[0], slp, st, lambda no: pub[0], dep)
        return out
    assert run(-318, 12, 12) == [12]              # 낮 3시 17분에 켜짐, 번호·당첨금 동시 발표
    assert run(-318, 6, 14) == [6, 14]            # 번호 먼저, 당첨금 나중
    assert run(268, 12, 12) == [268]              # 예약이 새벽 1시까지 밀려도 켜지는 즉시
    assert run(-228, 12, 12, fail=2) == [12, 16, 20]   # 배포가 두 번 실패해도 다시 시킴
    assert run(-318, 30, 30) == [] and run(18, 30, 30) == [30]   # 발표가 늦으면 첫 지킴이는 끝나고, 줄 선 다음 지킴이가 이어받음
    assert run(30, 12, 12, already=2) == []       # 이미 공개됐으면 할 일 없음
    assert run(-700, 12, 12) == []                # 너무 이르면 바로 끝냄
    assert run(-10, 9999, 9999) == []             # 끝내 발표가 없으면 시간이 다 돼 끝남
    assert len(run(-10, 5, 5, fail=99)) == 8      # 계속 실패하면 8번에서 멈춤
    print("자가 점검 통과")


if __name__ == "__main__":
    if "--test" in sys.argv:
        test(); sys.exit()
    with open("lotto645.csv", encoding="utf-8-sig") as f:
        last = [r for r in csv.reader(f) if r and r[0].isdigit()][-1]
    draw = datetime.strptime(last[1], "%Y%m%d").replace(hour=11, minute=35, tzinfo=timezone.utc) + timedelta(days=7)   # 토 20:35 한국 시각
    n = watch(int(last[0]) + 1, draw, lambda: datetime.now(timezone.utc), time.sleep, state, live, deploy)
    print(f"끝 (배포 {n}번 시킴)")
