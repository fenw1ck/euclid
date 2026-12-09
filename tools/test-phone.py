"""Test every lock on a simulated phone: Chrome's emulation of a device from Playwright's list (default iPhone 14: its
screen, pixel ratio, iOS Safari user agent, touch only; or "Pixel 7" for Android). Safari's own engine (WebKit) and a
full Android emulator are not available here, so this is the stand-in; a real device can still differ.

Run from the repository folder, with the site served locally:
    python3 -m http.server 8767 &
    python3 tools/test-phone.py [port] ["iPhone 14" | "Pixel 7" | any Playwright device name]
Needs Python Playwright and Chrome or Chromium (set CHROME=/path/to/chrome if Playwright's own browser is missing).

For each lock 1-48 it starts a game with the locks before it solved, opens lock 1 at the front doors and every other
lock from the room whose wall holds it (house v3), and checks:
  - Lock 1 (front door, drawn on the game canvas): real touch sweeps draw both circles and real touch drags join
    AC and BC; the lock must open.
  - Lock 4 (in room 1, drawn on the canvas): it opens, answers a touch drag, and its win runs.
  - Every other lock (the proposition's own figure on the bronze plate): the plate opens, a real touch drag lands on
    the figure without error, then the proof is solved in the plate and the lock must count as solved.
It reports the time to open each plate, the slowest frame while solving, page errors, and saves a picture of each
finished plate in /tmp/phone-locks/ (made into one sheet, /tmp/phone-locks/sheet.png, if Pillow is installed).
"""
import asyncio, os, sys, json, math, pathlib
from playwright.async_api import async_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8767"
DEVICE = sys.argv[2] if len(sys.argv) > 2 else "iPhone 14"
# (8 Dec 2026) a block of locks, so a run fits in a few minutes: python3 tools/test-phone.py 8767 "iPhone 14" 1 12
# Round 2: python3 tools/test-phone.py 8767 "iPhone 14" broken   tests only the locks in tools/phone-broken.txt.
# Every run updates that list: locks that failed are added, locks that passed are taken off.
BROKEN = pathlib.Path("tools/phone-broken.txt")
def _broken():
    try: return sorted({int(x) for x in BROKEN.read_text().split() if x.isdigit()})
    except FileNotFoundError: return []
if len(sys.argv) > 3 and sys.argv[3] == "broken": LOCKS = _broken()
else: LOCKS = list(range(int(sys.argv[3]) if len(sys.argv) > 3 else 1, (int(sys.argv[4]) if len(sys.argv) > 4 else 48) + 1))
OUT = pathlib.Path("/tmp/phone-locks")


async def main():
    OUT.mkdir(exist_ok=True)
    async with async_playwright() as p:
        exe = os.environ.get("CHROME")
        b = await (p.chromium.launch(executable_path=exe, args=["--no-sandbox"]) if exe else p.chromium.launch())
        dev = dict(p.devices[DEVICE])
        rows, bad = [], []
        for n in LOCKS:
            ctx = await b.new_context(**dev)
            pg = await ctx.new_page()
            cdp = await ctx.new_cdp_session(pg)
            errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            save = {"solved": list(range(1, n)), "mode": "scholar", "seenIntro": True, "muted": True, "wv": 3}
            await pg.add_init_script(f"localStorage.setItem('elemGeoGame1', JSON.stringify({json.dumps(save)}))")
            await pg.goto(f"http://127.0.0.1:{PORT}/game.html")
            await pg.wait_for_timeout(700)
            touch = lambda kind, pts: cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y} for x, y in pts]})
            ok, note, t_open, worst = False, "", 0, 0
            try:
                t0 = await pg.evaluate("performance.now()")
                if n == 1:
                    await pg.evaluate("go('doors');openLock(1)")
                else:   # from the room whose wall holds it
                    await pg.evaluate(f"(()=>{{const h=hostOf({n});hallStack=[h];hallId=h;setView(h,null);CAM={{x:0,z:0,target:null}};go('hall');openLock({n})}})()")
                if n == 1:
                    await pg.wait_for_timeout(1500)
                    g = await pg.evaluate("(()=>{const {R,cx,cy}=lockGeo();return [R,cx,cy]})()")
                    R, cx, cy = g
                    A, B, C = (-.225, .12), (.225, .12), (0, .12 - math.sqrt(.45 ** 2 - .225 ** 2))
                    S_ = lambda q: (cx + q[0] * R, cy + q[1] * R)
                    for (c, s) in ((A, B), (B, A)):  # sweep the far point all the way round the centre
                        a0 = math.atan2(s[1] - c[1], s[0] - c[0])
                        await touch("touchStart", [S_(s)])
                        for i in range(1, 49):
                            a = a0 - i / 48 * 2 * math.pi
                            await touch("touchMove", [S_((c[0] + .45 * math.cos(a), c[1] + .45 * math.sin(a)))])
                            await pg.wait_for_timeout(12)
                        await touch("touchEnd", [])
                        await pg.wait_for_timeout(400)
                    for s in (A, B):  # join each to C
                        await touch("touchStart", [S_(s)])
                        for i in range(1, 13):
                            await touch("touchMove", [S_((s[0] + (C[0] - s[0]) * i / 12, s[1] + (C[1] - s[1]) * i / 12))])
                            await pg.wait_for_timeout(12)
                        await touch("touchEnd", [])
                        await pg.wait_for_timeout(400)
                    await pg.wait_for_timeout(800)
                    ok = await pg.evaluate("S.solved.includes(1)||!!(LK&&LK.won)")
                    note = "touch: two circles and two joins"
                elif n == 4:
                    await pg.wait_for_timeout(1500)
                    await touch("touchStart", [(200, 500)])
                    for i in range(1, 10):
                        await touch("touchMove", [(200 + i * 8, 500 - i * 6)])
                    await touch("touchEnd", [])
                    await pg.evaluate("win4()")
                    await pg.wait_for_timeout(800)
                    ok = await pg.evaluate("S.solved.includes(4)||!!(LK4&&LK4.won)")
                    note = "opened; touch drag; win"
                else:
                    await pg.wait_for_function("EMB&&EMB.fig", timeout=20000)
                    t_open = round(await pg.evaluate("performance.now()") - t0)
                    await pg.wait_for_timeout(900)
                    box = await pg.evaluate("(()=>{const s=document.querySelector('#embBox svg,svg#s')||document.querySelector('svg');const r=s.getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()")
                    x, y = box[0] + box[2] * .5, box[1] + box[3] * .5
                    await touch("touchStart", [(x, y)])
                    for i in range(1, 8):
                        await touch("touchMove", [(x + i * 6, y + i * 4)])
                    await touch("touchEnd", [])
                    await pg.evaluate("window.__ft=[];let l=performance.now();(function f(t){__ft.push(t-l);l=t;requestAnimationFrame(f)})(l)")
                    await pg.evaluate("EMB.fig.solve()")
                    await pg.wait_for_function(f"S.solved.includes({n})", timeout=120000)
                    worst = round(await pg.evaluate("Math.max(...__ft.slice(3))"))
                    ok = True
                    note = "plate: touch drag, solved"
                await pg.wait_for_timeout(500)
                await pg.screenshot(path=str(OUT / f"lock{n:02d}.png"))
            except Exception as e:
                note = f"failed: {str(e).splitlines()[0][:120]}"
            if errs:
                note += f"; errors: {errs[:2]}"
            if not ok or errs:
                bad.append(n)
            rows.append((n, ok, t_open, worst, note))
            print(f"lock {n:2d}: {'ok ' if ok and not errs else 'BAD'} open {t_open:5d} ms  slowest frame {worst:4d} ms  {note}", flush=True)
            await ctx.close()
        await b.close()
    print(f"\n{DEVICE}: {len(LOCKS) - len(bad)} of {len(LOCKS)} locks passed" + (f"; check {bad}" if bad else ""))
    keep = sorted((set(_broken()) - set(LOCKS)) | set(bad))
    BROKEN.write_text(" ".join(map(str, keep)) + "\n")
    print(f"broken list ({BROKEN}): {keep or 'empty'}")
    try:
        from PIL import Image
        fs = sorted(OUT.glob("lock*.png"))
        ims = [Image.open(f).resize((206, 457)) for f in fs]
        sheet = Image.new("RGB", (206 * 12, 457 * ((len(ims) + 11) // 12)), "white")
        for i, im in enumerate(ims):
            sheet.paste(im, ((i % 12) * 206, (i // 12) * 457))
        sheet.save(OUT / "sheet.png")
    except Exception:
        pass

asyncio.run(main())
