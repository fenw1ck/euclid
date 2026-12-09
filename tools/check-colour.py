"""Measure scenes against the 60-30-10 colour rule (Art-Assets style guide, 8 Dec 2026).

For one room of each type, the doorway screen, the Bag and a lock plate, it takes a screenshot (HUD hidden where it
can be), groups the pixels into three colours by area (k-means), and measures the accent: bright, saturated pixels.
The rule wants about 60 / 30 / 10 by area, with the accent kept for what matters.

Run from the repository folder, with the site served locally:
    python3 -m http.server 8767 &
    python3 tools/check-colour.py            prints a table; writes colour/*.png (not committed)
Needs Python Playwright with Chromium, Pillow and numpy.
"""
import asyncio, colorsys, pathlib
import numpy as np
from PIL import Image
from playwright.async_api import async_playwright

URL = "http://127.0.0.1:8767/game.html"
OUT = pathlib.Path("colour"); OUT.mkdir(exist_ok=True)
SAVE = "{solved:[...Array(47).keys()].map(i=>i+1),mode:'crawler',seenIntro:true,muted:true,wv:3}"


def measure(path):
    im = Image.open(path).convert("RGB").resize((240, 150))
    px = np.asarray(im, dtype=float).reshape(-1, 3) / 255
    hsv = np.array([colorsys.rgb_to_hsv(*p) for p in px])
    accent = float(((hsv[:, 1] > .45) & (hsv[:, 2] > .55)).mean())
    rng = np.random.default_rng(1)
    c = px[rng.choice(len(px), 3, replace=False)]
    for _ in range(25):
        lab = ((px[:, None, :] - c[None]) ** 2).sum(2).argmin(1)
        c = np.array([px[lab == k].mean(0) if (lab == k).any() else c[k] for k in range(3)])
    share = sorted((float((lab == k).mean()) for k in range(3)), reverse=True)
    return share, accent


def verdict(share, accent):
    d, s, t = share
    notes = []
    if d < .5: notes.append("no clear dominant colour")
    if d > .8: notes.append("one colour fills almost everything")
    if accent > .18: notes.append("too much accent")
    if accent < .02: notes.append("almost no accent")
    return "ok" if not notes else "; ".join(notes)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 900, "height": 600})
        await pg.add_init_script(f"localStorage.setItem('elemGeoGame1', JSON.stringify({SAVE}))")
        await pg.goto(URL); await pg.wait_for_timeout(1200)
        shots = []
        await pg.evaluate("go('doors')"); await pg.wait_for_timeout(700)
        await pg.screenshot(path=str(OUT / "doors.png")); shots.append(("doorway screen", OUT / "doors.png"))
        types = await pg.evaluate("(()=>{const o={};for(let n=2;n<48;n++){const t=roomType(n);if(t&&!o[t]&&!mindOf(n))o[t]=n}return o})()")
        for t, n in types.items():
            await pg.evaluate(f"travelTo({n})"); await pg.wait_for_timeout(1300)
            await pg.evaluate("for(const m of mobsOf(hallId))m.hp=0;document.querySelectorAll('#achpop,.achpop,#toast').forEach(e=>e.style.opacity=0)")
            await pg.wait_for_timeout(300)
            f = OUT / f"room-{t}.png"; await pg.screenshot(path=str(f)); shots.append((f"room {n} ({t})", f))
        await pg.evaluate("menuOpen('inv')"); await pg.wait_for_timeout(500)
        await pg.screenshot(path=str(OUT / "bag.png")); shots.append(("Bag", OUT / "bag.png"))
        await b.close()
    print(f"{'scene':28} {'dominant':>8} {'second':>7} {'third':>6} {'accent':>7}  verdict")
    for name, f in shots:
        share, acc = measure(f)
        print(f"{name:28} {share[0]:8.0%} {share[1]:7.0%} {share[2]:6.0%} {acc:7.1%}  {verdict(share, acc)}")

asyncio.run(main())
