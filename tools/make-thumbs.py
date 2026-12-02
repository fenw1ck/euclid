"""Rebuild thumbs.js: the final figure of each proposition, for the home page.

Run from the repository folder:  python3 tools/make-thumbs.py
Needs Python Playwright and Chrome or Chromium. Each proposition is opened, solved with
"Solve it for me" in fast mode, and its finished SVG figure is saved (pulses, arrows,
the hand and captions removed; numbers rounded). The thumbnails use the page's CSS
colour variables, so they follow light and dark mode.

thumbs.js is kept in the repository: this only needs running again when a proof's finished figure changes. It is
repeatable (1 Dec 2026): a finished proof can still redraw a moment later (a closing frame, a late timer, as on 1.28
and 1.29), so the figure is only taken once it has stayed the same for three looks in a row, 150 ms apart. Two runs
give the same thumbs.js byte for byte, so a re-run only changes the proofs that really changed.
Set CHROME=/path/to/chrome if Playwright's own browser is missing.
"""
import asyncio, json, os, pathlib, re
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent

async def main():
    async with async_playwright() as p:
        exe = os.environ.get("CHROME")
        b = await (p.chromium.launch(executable_path=exe) if exe else p.chromium.launch())
        pg = await b.new_page(viewport={"width": 800, "height": 900})
        await pg.add_init_script("window.FASTMODE=1;localStorage.clear()")
        await pg.goto((ROOT / "index.html").as_uri())
        out = {}
        for i in range(1, 49):
            r = await pg.evaluate("""async id=>{go(id);await solveAll();for(let k=0;k<200&&!W.won;k++)await new Promise(r=>setTimeout(r,20));
            const snap=()=>{if(P.kind==='play')fit();draw();const c=svg.cloneNode(true);c.querySelectorAll('.pulse,.arrow,.cursor,.tag,.flash').forEach(e=>e.remove());return svg.getAttribute('viewBox')+'|'+c.innerHTML};
            const frame=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
            let last=null,same=0;for(let k=0;k<60&&same<3;k++){while(W.busy)await new Promise(r=>setTimeout(r,20));await frame();const s=snap();await frame();const s2=snap();if(s2===last)same++;else{same=1;last=s2}await new Promise(r=>setTimeout(r,150))}
            const i=last.indexOf('|');return{won:W.won,vb:last.slice(0,i),h:last.slice(i+1),stable:same>=3}}""", i)
            if not r["stable"]:
                print("still changing after 9 s:", i)
            if not r["won"]:
                print("not solved:", i)
            out[i] = {"vb": " ".join(str(round(float(x), 1)) for x in r["vb"].split()), "h": re.sub(r"(\d+\.\d)\d+", r"\1", r["h"])}
        js = "/* final figures for the home page thumbnails, made by tools/make-thumbs.py */\nwindow.THUMBS=" + json.dumps(out, separators=(",", ":")) + ";\n"
        (ROOT / "thumbs.js").write_text(js)
        print("wrote thumbs.js,", len(js), "bytes")
        await b.close()

asyncio.run(main())
