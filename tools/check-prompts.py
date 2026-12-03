"""Check every prompt against the prompt rules (NOTES.md, "Prompts").

Run from the repository folder:  python3 tools/check-prompts.py
Needs Python Playwright and Chrome or Chromium (set CHROME=/path/to/chrome if Playwright's own browser is missing).

It solves all 48 propositions (every case) in fast mode and collects each progress line the learner would see
("Next: ..."), then reads every correction line (say("...")) from figure.js. Corrections built from a template
(say(`... ${d.op.c} ...`)) are checked too: their words like the others, and, in every proposition, each point the
template would name, which must have a letter on the figure (an engine helper point has none). Each line is checked against the rules
that can be checked by a machine; the others are for a person reading the list. It writes prompts.csv (every
progress line, the proposition it appears in, and any rule it breaks) and prints a summary.
"""
import asyncio, csv, os, pathlib, re
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent

# Rule 1: a progress line starts with the move the hands make.
VERBS = {"drag", "swing", "sweep", "pull", "slide", "turn", "flip", "drop", "carry", "tap", "push", "grab",
         "join", "follow", "press", "lay", "spin", "stretch", "straighten", "move", "touch", "bring", "put", "cut"}
MAX_NEXT = 14   # Rule 4: words in a progress line (after "Next: "); two short lines on a phone plate
MAX_SAY = 16    # Rule 4: words in a correction line

COLLECT = """async ([id,c])=>{CASE[id]=c;load(id);const seen=new Set(),out=[];
  const grab=()=>{const t=document.getElementById('prg').textContent;if(t.startsWith('Next: ')&&!seen.has(t)){seen.add(t);out.push(t.slice(6))}};
  const mo=new MutationObserver(grab);mo.observe(document.getElementById('prg'),{childList:true,characterData:true,subtree:true});grab();
  await solveAll();for(let k=0;k<300&&!W.won;k++)await new Promise(r=>setTimeout(r,20));mo.disconnect();return{n:(P.cases||[0]).length,lines:out}}"""


# Each correction template in figure.js: the move type whose op fills it in, and how to get the points it names from
# that op (JS, given o). A template not listed here stops the script, so a new one can't go unchecked.
TEMPLATES = {
    "Step by step: Proposition ${n.prop}.": None,  # a number, no point
    "Keep going: now it swings round ${nx.c}.": ("rot", "[o.c]"),
    "Drop the line from ${d.op.c} straight down, through ${d.op.a}${d.op.b} and past it.": ("drop", "[o.c,o.a,o.b]"),
    "Drop the angle on ${d.op.to}.": ("angcopy", "[o.to]"),
    "Drag ${d.op.n} all the way back.": ("home", "[o.n]"),
    "Drop it on the corner ${d.k.b[0]}.": ("stretch", "o.pairs.flat().map(w=>w[0])"),
    "Drop it on the corner ${op.to[0]}.": ("gemin", "[o.to[0]]"),
    "Drag the triangle so ${d.op.tri[0]} lands on ${d.op.to[0]}.": ("lay", "[o.tri[0],o.to[0]]"),
    "Not parallel yet: turn it until the angles at ${d.op.p} match the coloured angles at ${d.op.tt}.": ("swiv", "[o.p,o.tt]"),
}
# the points a template would name, in every proposition: those with no letter on the figure
NAMES = """async ([id,c,tps])=>{CASE[id]=c;load(id);await solveAll();for(let k=0;k<300&&!W.won;k++)await new Promise(r=>setTimeout(r,20));
  const out=[];for(const [tp,t,js] of tps){const f=new Function('o','return '+js);for(const o of OPS)if(o.t===t){let ns=[];try{ns=f(o)}catch(e){}
  for(const n of ns)if(n&&(unlab(n)||/^_/.test(n)))out.push([tp,n])}}return out}"""


def check_next(t):
    bad = []
    words = t.split()
    if not words:
        return ["empty"]
    if words[0].rstrip(":,").lower() not in VERBS and not t.startswith("pretend"):
        bad.append(f"starts with '{words[0]}', not a move")
    if t[0] != t[0].lower():
        bad.append("starts with a capital (it follows 'Next: ')")
    if t.endswith("."):
        bad.append("ends with a full stop")
    n = len(re.sub(r"\s*\(Prop \d+\)$", "", t).split())  # the "(Prop N)" label is not counted
    if n > MAX_NEXT:
        bad.append(f"{n} words (most {MAX_NEXT})")
    if re.search(r"_\d|undefined|null|NaN", t):
        bad.append("shows an engine name")
    return bad


def check_say(t):
    bad = []
    t = re.sub(r"\$\{[^}]*\}", "X", t)  # a template's ${...} counts as one word
    if t[0] != t[0].upper():
        bad.append("starts with a small letter")
    if not t.rstrip().endswith((".", "!", "?")):
        bad.append("does not end with . ! or ?")
    if len(t.split()) > MAX_SAY:
        bad.append(f"{len(t.split())} words (most {MAX_SAY})")
    return bad


async def main():
    rows, problems = [], 0
    async with async_playwright() as p:
        exe = os.environ.get("CHROME")
        b = await (p.chromium.launch(executable_path=exe) if exe else p.chromium.launch())
        pg = await b.new_page(viewport={"width": 800, "height": 900})
        await pg.add_init_script("window.FASTMODE=1;localStorage.clear()")
        await pg.goto((ROOT / "index.html").as_uri())
        src = (ROOT / "figure.js").read_text()
        temps = sorted(set(re.findall(r'say\(`([^`]{2,})`\)', src)))
        unknown = [x for x in temps if x not in TEMPLATES]
        if unknown:
            raise SystemExit("add these correction templates to TEMPLATES: " + " | ".join(unknown))
        tps = [[k, v[0], v[1]] for k, v in TEMPLATES.items() if v]
        nameless = {}
        seen = {}
        for i in range(1, 49):
            c, n = 0, 1
            while c < n:
                r = await pg.evaluate(COLLECT, [i, c])
                n = r["n"]
                for tp, nm in await pg.evaluate(NAMES, [i, c, tps]):
                    nameless.setdefault(tp, []).append(f"1.{i}" + (f" case {c + 1}" if n > 1 else "") + f": {nm}")
                for t in r["lines"]:
                    seen.setdefault(t, []).append(f"1.{i}" + (f" case {c + 1}" if n > 1 else ""))
                c += 1
        await b.close()
    for t, where in seen.items():
        bad = check_next(t)
        problems += bool(bad)
        rows.append(["progress", t, len(t.split()), " ".join(dict.fromkeys(where)), "; ".join(bad)])
    src = (ROOT / "figure.js").read_text()
    for t in sorted(set(re.findall(r'say\("([^"]{2,})"\)', src))):
        bad = check_say(t)
        problems += bool(bad)
        rows.append(["correction", t, len(t.split()), "", "; ".join(bad)])
    for t in temps:
        bad = check_say(t)
        # a template whose call first asks unlab(...) and says a plain line instead is safe
        guarded = all("unlab" in src[max(0, m.start() - 90):m.start()] for m in re.finditer(re.escape("`" + t + "`"), src))
        if nameless.get(t) and not guarded:
            bad.append("names a point with no letter (" + ", ".join(dict.fromkeys(nameless[t])) + ")")
        problems += bool(bad)
        rows.append(["correction (template)", t, len(t.split()), "", "; ".join(bad)])
    with open(ROOT / "prompts.csv", "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["Kind", "Prompt", "Words", "Where", "Breaks"])
        w.writerows(rows)
    print(f"wrote prompts.csv: {len(rows)} prompts, {problems} break a rule")
    for r in rows:
        if r[4]:
            print(f"  [{r[0]}] {r[1]}  ->  {r[4]}  ({r[3]})")

asyncio.run(main())
