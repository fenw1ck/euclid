"""Test the three minigames on a simulated phone: the kitchens' dish puzzle (Tower of Hanoi), the trap panels' knight's
tour (on the back of a door), and the statue shop's gem puzzle (peg solitaire, "Refresh the inventory").

Run from the repository folder, with the site served locally:
    python3 -m http.server 8767 &
    python3 tools/test-minigames.py [port] ["iPhone 14" | "Pixel 7" | any Playwright device name]
Needs Python Playwright and Chrome or Chromium.

Part 1, every room (fast, in the page): each puzzle the house can show must be solvable.
  - Kitchens: the dish count for the room's level, and the fewest moves (2^(n-1) - 1).
  - Rooms that can hold traps: the room's knight's tour board and start square; a search must find a full tour.
  - Statue shops: the first ten gem puzzles of each shop (each refresh is a new one); a search must leave one gem.
Part 2, real touches (one room for every puzzle size): the puzzle is opened the way a player opens it and played to the
end with touch drags and taps on the phone screen, using the solutions from part 1:
  - Dishes: tap the shelf beside the stove; a bigger dish on a smaller one must be refused; Start again must reset;
    freeing the blue china must give three cooked foods and tidy the shelf for the day.
  - Knight: walk back through a doorway already walked today; the back of the door must ask; Disarm opens the tour;
    an illegal square must be refused; Undo must step back; finishing must switch the room's traps off and walk you in.
  - Gems: open the shop, tap Refresh the inventory; an illegal jump must be refused; Undo and Start again must work;
    leaving one gem must change the shop's stock.
It reports each check and any page errors, and saves a picture of each finished puzzle in /tmp/minigames/.
"""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright

PORT = sys.argv[1] if len(sys.argv) > 1 else "8767"
DEVICE = sys.argv[2] if len(sys.argv) > 2 else "iPhone 14"
OUT = pathlib.Path("/tmp/minigames")

# ---- in-page helpers: solvers and the room lists ----
HELPERS = r"""
window.T={};
T.hanoi=(n,a,b,c,out)=>{if(!n)return out;T.hanoi(n-1,a,c,b,out);out.push([a,b]);T.hanoi(n-1,c,b,a,out);return out};
T.knTourPath=(R,C,r0,c0)=>{const seen=new Uint8Array(R*C),N=R*C,path=[];let steps=0;
 const nb=(r,c)=>KN_MOVES.map(([a,b])=>[r+a,c+b]).filter(([y,x])=>y>=0&&y<R&&x>=0&&x<C&&!seen[y*C+x]);
 const go=(r,c,k)=>{seen[r*C+c]=1;path.push([r,c]);if(k===N)return true;if(++steps>2e6)return false;
  const L=nb(r,c).sort((p,q)=>nb(...p).length-nb(...q).length);for(const[y,x]of L)if(go(y,x,k+1))return true;seen[r*C+c]=0;path.pop();return false};
 return go(r0,c0,1)?path:null};
T.pegSolve=(n,pegs0)=>{/* depth-first over bitmasks of the holes, remembering dead positions */const idx={},cells=[];for(let r=0;r<n;r++)for(let c=0;c<=r;c++){idx[r*16+c]=cells.length;cells.push([r,c])}
 const J=[];cells.forEach(([r,c],a)=>{for(const[dr,dc]of PEG_DIRS){const b=idx[(r+dr)*16+c+dc],t=idx[(r+2*dr)*16+c+2*dc];if(r+2*dr>=0&&r+2*dr<n&&c+2*dc>=0&&c+2*dc<=r+2*dr&&b!==undefined&&t!==undefined)J.push([a,b,t])}});
 let m0=0;for(const k of pegs0)m0|=1<<idx[k];const dead=new Set(),pc=x=>{let k=0;while(x){x&=x-1;k++}return k};
 const go=m=>{if(pc(m)===1)return[];if(dead.has(m))return null;for(const[a,b,t]of J){if((m>>a&1)&&(m>>b&1)&&!(m>>t&1)){const r=go(m&~(1<<a)&~(1<<b)|1<<t);if(r){r.unshift([...cells[a],...cells[t]]);return r}}}dead.add(m);return null};
 return go(m0)};
T.pip=(p,q)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++){if(((q[i][1]>p[1])!==(q[j][1]>p[1]))&&(p[0]<(q[j][0]-q[i][0])*(p[1]-q[i][1])/(q[j][1]-q[i][1])+q[i][0]))c=!c}return c};
/* a point of a hit area that nothing drawn later covers (a creature can stand in front of the shelf) */
T.clearHit=kind=>{const h=hallHits.find(h=>h.kind===kind);if(!h)return null;const xs=h.poly.map(p=>p[0]),ys=h.poly.map(p=>p[1]);
 for(const fy of[.5,.6,.7,.4,.8,.3,.9])for(const fx of[.5,.4,.6,.3,.7,.2,.8,.1,.9]){const p=[Math.min(...xs)+(Math.max(...xs)-Math.min(...xs))*fx,Math.min(...ys)+(Math.max(...ys)-Math.min(...ys))*fy];
  let top=null;for(let i=hallHits.length-1;i>=0;i--)if(T.pip(p,hallHits[i].poly)){top=hallHits[i];break}if(top===h)return p}return null};
T.rooms=()=>Object.keys(WBOX).map(Number).filter(n=>WR(n));
T.sweep=()=>{const out={kitchens:[],traps:[],shops:[],fail:[]};
 for(const n of T.rooms()){const RT=roomType(n),lv=lvl(n);
  if(RT==="kitchen"){const nd=lv<15?4:lv<30?5:6;out.kitchens.push([n,nd,2**(nd-1)-1])}
  if(!noTrapsBase(n)&&!statueDoor(n)&&(WNB[n]||[]).some(m=>m>0)){const was=S.knPlays;for(const np of[0,3,6,10,15]){S.knPlays=np;const pz=knPuzzle(n),p=T.knTourPath(pz.R,pz.C,pz.start[0],pz.start[1]);if(p&&p.length===pz.R*pz.C)out.traps.push([n,pz.R+"x"+pz.C,np]);else out.fail.push("knight room "+n+" "+pz.R+"x"+pz.C+" start "+pz.start)}S.knPlays=was}
  if(RT==="greenhouse"&&fixturesOf(n).some(o=>o.kind==="shop")){let ok=0;for(let k=0;k<10;k++){const pz=pegPuzzle(n*97+k+1,lv),m=T.pegSolve(pz.n,pz.pegs);if(m)ok++;else out.fail.push("gems room "+n+" refresh "+k)}out.shops.push([n,pegSpec(lv).n+" rows, "+(pegSpec(lv).k+1)+" gems",ok+"/10"])}}
 return out};
"""


async def main():
    say = lambda m: print(m, flush=True)
    OUT.mkdir(exist_ok=True)
    fails, notes = [], []
    ok = lambda c, msg: (notes.append(("ok  " if c else "FAIL") + "  " + msg), None if c else fails.append(msg))
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(**p.devices[DEVICE])
        pg = await ctx.new_page()
        cdp = await ctx.new_cdp_session(pg)
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        url = f"http://localhost:{PORT}/game.html"

        async def touch(kind, x=0, y=0):
            await cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [] if kind == "touchEnd" else [{"x": x, "y": y}]})

        async def drag(a, z, steps=6):
            await touch("touchStart", *a)
            for i in range(1, steps + 1):
                await touch("touchMove", a[0] + (z[0] - a[0]) * i / steps, a[1] + (z[1] - a[1]) * i / steps)
                await pg.wait_for_timeout(12)
            await touch("touchEnd")
            await pg.wait_for_timeout(60)

        async def tap(x, y):
            await touch("touchStart", x, y); await pg.wait_for_timeout(30); await touch("touchEnd"); await pg.wait_for_timeout(60)

        async def canvas_pt(sel, x, y, w, h):
            r = await pg.evaluate(f"(()=>{{const b=document.querySelector('{sel}').getBoundingClientRect();return [b.left,b.top,b.width,b.height]}})()")
            return [r[0] + x * r[2] / w, r[1] + y * r[3] / h]

        async def start_in(room, F=None, extra=""):
            await pg.goto(url); await pg.wait_for_timeout(1200)
            await pg.evaluate("""([room,extra])=>{localStorage.clear();S.mode='crawler';S.seenIntro=true;S.solved=[...Array(Math.min(47,lvl(room)+3)).keys()].map(i=>i+1);
              S.inv=[];S.walk=null;S.arm={};S.trapsOff={};S.hanoi={};S.shopSeed={};S.coins=0;S.knPlays=0;S.at={id:room,F:canonF(room),x:0,z:1,stack:[room]};eval(extra);save()}""", [room, extra])
            await pg.reload(); await pg.wait_for_timeout(1200)
            await pg.evaluate("document.getElementById('cont').click()")
            await pg.wait_for_function("typeof scene!=='undefined'&&scene==='hall'", timeout=20000)
            await pg.wait_for_timeout(800)
            await pg.evaluate(HELPERS)

        # ---------- part 1: every room ----------
        await pg.goto(url); await pg.wait_for_timeout(1500)
        await pg.evaluate(HELPERS)
        say("part 1: every room");sw = await pg.evaluate("T.sweep()")
        ok(not sw["fail"], f"every puzzle solvable: {len(sw['kitchens'])} kitchens, {len(sw['traps'])} trap rooms, {len(sw['shops'])} shops x 10 refreshes" + ("" if not sw["fail"] else "; " + "; ".join(sw["fail"][:8])))
        notes.append("      kitchens (room, dishes, fewest moves): " + json.dumps(sw["kitchens"]))
        notes.append("      knight boards by tours finished: " + json.dumps(sorted(set((t[2], t[1]) for t in sw["traps"]))))
        notes.append("      shops: " + json.dumps(sw["shops"]))

        say("part 2a: dishes")
        by_n = {}
        for r, nd, best in sw["kitchens"]:
            by_n.setdefault(nd, r)
        for nd, room in sorted(by_n.items()):
            await start_in(room)
            # a creature can stand in front of the shelf: this test is about the shelf, so the room's creatures are put down
            await pg.evaluate("mobsOf(hallId).forEach(m=>m.hp=0)"); await pg.wait_for_timeout(400)
            hit = await pg.evaluate("T.clearHit('dishes')")
            if not hit:  # the stove may be behind you: turn round
                await pg.evaluate("turnRound()"); await pg.wait_for_timeout(1500)
                hit = await pg.evaluate("T.clearHit('dishes')")
            ok(bool(hit), f"room {room}: the dish shelf is in view and can be tapped")
            if not hit:
                continue
            await tap(*hit); await pg.wait_for_timeout(500)
            opened = await pg.evaluate("!!HAN")
            if not opened:
                print("debug", room, hit, await pg.evaluate(f"[scene,hallId,(()=>{{const e=document.elementFromPoint({hit[0]},{hit[1]});return e&&(e.id||e.tagName)}})(),document.getElementById('toast').textContent]"))
            ok(opened, f"room {room}: tapping the shelf opens the dish puzzle")
            if not opened:
                continue
            got_nd = await pg.evaluate("HAN.nd")
            ok(got_nd == nd, f"room {room}: {got_nd} dishes (expected {nd})")
            post = lambda i: canvas_pt("#hanc", 480 * (i * 2 + 1) / 6, 160, 480, 260)
            # a bigger dish on a smaller one is refused
            await drag(await post(0), await post(1)); await drag(await post(0), await post(1))
            st = await pg.evaluate("JSON.stringify(HAN.posts)")
            ok(json.loads(st)[1] == [1], f"room {room}: a bigger dish cannot go on a smaller one")
            await pg.evaluate("document.getElementById('hanr').click()"); await pg.wait_for_timeout(100)
            ok(await pg.evaluate(f"HAN.moves===0&&HAN.posts[0].length===HAN.nd"), f"room {room}: Start again resets the stack")
            moves = await pg.evaluate(f"T.hanoi({nd - 1},0,1,2,[])")
            inv0 = await pg.evaluate("S.inv.length")
            for a, z in moves:
                await drag(await post(a), await post(z))
            await pg.wait_for_timeout(300)
            await pg.screenshot(path=str(OUT / f"dishes-{nd}.png"))
            msg = await pg.evaluate("(document.getElementById('hanm')||{}).textContent||''")
            ok("fewest possible" in msg, f"room {room}: freed in {len(moves)} moves, the fewest ({msg})")
            await pg.wait_for_timeout(1800)
            ok(await pg.evaluate(f"hanoiDone({room})"), f"room {room}: the shelf is done for today")
            ok(await pg.evaluate("S.inv.length") - inv0 + await pg.evaluate(f"((S.drops||{{}})[{room}]||[]).length") >= 3, f"room {room}: three cooked foods given")

        say("part 2b: knight")
        by_b = {}
        # (3 Dec 2026) the board follows the number of tours finished (S.knPlays), not the room
        for r, bd, np in sw["traps"]:
            by_b.setdefault(bd, (r, np))
        for bd, (room, np) in sorted(by_b.items()):
            await start_in(room, extra=f"S.knPlays={np}")
            nb = await pg.evaluate(f"(WNB[{room}]||[]).find(m=>m>0&&doorState(m)==='open'&&!statueDoor(m))")
            if nb is None:
                nb = await pg.evaluate(f"(WNB[{room}]||[]).find(m=>m>0)")
            # stand in the neighbour, having walked the doorway already today
            await pg.evaluate(f"""(()=>{{const w=walkDay();w.ways[Math.min({room},{nb})+'-'+Math.max({room},{nb})]=1;hallId={nb};hallStack=[{nb}];setView({nb},null);scene='hall'}})()""")
            await pg.evaluate(f"enterHall({room})"); await pg.wait_for_timeout(400)
            asked = await pg.evaluate("(document.getElementById('tdov')||{style:{}}).style.display==='flex'")
            ok(asked, f"board {bd} (room {room}, from {nb}): the back of the door asks before the trap is set")
            if not asked:
                continue
            await pg.evaluate("document.getElementById('tdkn').click()"); await pg.wait_for_timeout(400)
            ok(await pg.evaluate(f"!!KN&&KN.room==={room}"), f"board {bd}: Disarm opens the knight's tour for room {room}")
            R, C, start = await pg.evaluate("[KN.R,KN.C,KN.path[0]]")
            cs = 420 // max(R, C); Wd = C * cs + 20; Hd = R * cs + 20
            sq = lambda r, c: canvas_pt("#knc", 10 + c * cs + cs / 2, 10 + r * cs + cs / 2, Wd, Hd)
            path = await pg.evaluate(f"T.knTourPath({R},{C},{start[0]},{start[1]})")
            # an illegal square is refused, Undo steps back
            bad = [(r, c) for r in range(R) for c in range(C) if (r, c) != tuple(start) and (abs(r - start[0]), abs(c - start[1])) not in ((1, 2), (2, 1))][0]
            await tap(*(await sq(*bad)))
            ok(await pg.evaluate("KN.path.length") == 1, f"board {bd}: a square a knight cannot reach is refused")
            await tap(*(await sq(*path[1]))); await pg.evaluate("document.getElementById('knu').click()")
            ok(await pg.evaluate("KN.path.length") == 1, f"board {bd}: Undo steps back")
            for i, (r, c) in enumerate(path[1:]):
                if i % 2:
                    await tap(*(await sq(r, c)))
                else:  # every other move is a drag of the knight itself
                    h = await pg.evaluate("KN.path[KN.path.length-1]")
                    await drag(await sq(*h), await sq(r, c))
            await pg.wait_for_timeout(200)
            await pg.screenshot(path=str(OUT / f"knight-{bd}.png"))
            await pg.wait_for_timeout(1600)
            ok(await pg.evaluate(f"trapsOff({room})"), f"board {bd}: all {R*C} squares visited, room {room}'s traps are off")
            ok(await pg.evaluate("S.knPlays") == np + 1, f"board {bd}: the tour is counted ({np} -> {np + 1}), so the next board can grow")
            await pg.wait_for_timeout(1200)
            ok(await pg.evaluate(f"hallId==={room}&&!S.arm[{room}]"), f"board {bd}: you walk into room {room} with no trap set")

        say("part 2c: gems")
        by_g = {}
        for r, desc, okn in sw["shops"]:
            by_g.setdefault(desc, r)
        for desc, room in sorted(by_g.items()):
            await start_in(room)
            await pg.evaluate("shopOpen()"); await pg.wait_for_timeout(400)
            stock0 = await pg.evaluate("JSON.stringify(shopStock())")
            btn = await pg.evaluate("(()=>{const b=document.getElementById('shopgame');if(!b)return null;b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,b.textContent]})()")
            ok(bool(btn) and btn[2] == "Refresh the inventory", f"{desc} (room {room}): the shop has Refresh the inventory")
            if not btn:
                continue
            await pg.wait_for_timeout(200)
            btn = await pg.evaluate("(()=>{const r=document.getElementById('shopgame').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
            await tap(*btn); await pg.wait_for_timeout(400)
            ok(await pg.evaluate("!!PEG"), f"{desc}: the gem puzzle opens")
            n, pegs = await pg.evaluate("[PEG.n,[...PEG.pegs]]")
            S0 = 440; step = S0 * .72 / (n - 1)
            hole = lambda r, c: canvas_pt("#pegc", S0 / 2 + (c - r / 2) * step, S0 * .17 + r * step * .866, S0, S0 * .92)
            sol = await pg.evaluate(f"T.pegSolve({n},{json.dumps(pegs)})")
            ok(bool(sol), f"{desc}: solvable from {len(pegs)} gems")
            # an illegal jump (onto a neighbouring hole) is refused
            r0, c0 = pegs[0] >> 4, pegs[0] & 15
            nbrs = [(r0 + dr, c0 + dc) for dr, dc in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1)) if 0 <= r0 + dr < n and 0 <= c0 + dc <= r0 + dr and ((r0 + dr) * 16 + c0 + dc) not in pegs]
            if nbrs:
                await drag(await hole(r0, c0), await hole(*nbrs[0]))
                ok(await pg.evaluate("PEG.pegs.size") == len(pegs), f"{desc}: a gem cannot step into the next hole")
            r, c, tr, tc = sol[0]
            await drag(await hole(r, c), await hole(tr, tc))
            ok(await pg.evaluate("PEG.pegs.size") == len(pegs) - 1, f"{desc}: a jump takes the gem jumped over")
            await pg.evaluate("document.getElementById('pegu').click()")
            ok(await pg.evaluate("PEG.pegs.size") == len(pegs), f"{desc}: Undo puts it back")
            await drag(await hole(r, c), await hole(tr, tc)); await pg.evaluate("document.getElementById('pegr').click()")
            ok(await pg.evaluate("PEG.pegs.size") == len(pegs), f"{desc}: Start again resets the board")
            for r, c, tr, tc in sol:
                await drag(await hole(r, c), await hole(tr, tc))
            await pg.wait_for_timeout(200)
            await pg.screenshot(path=str(OUT / f"gems-{n}rows-{len(pegs)}.png"))
            await pg.wait_for_timeout(1600)
            ok(await pg.evaluate(f"!PEG&&(S.shopSeed||{{}})[{room}]===1"), f"{desc}: one gem left, the statue refreshes its stock")
            ok(await pg.evaluate("JSON.stringify(shopStock())") != stock0, f"{desc}: the ten things for sale changed")

        ok(not errs, "no page errors" + ("" if not errs else ": " + "; ".join(errs[:5])))
        await b.close()
    print("\n".join(notes))
    print(f"\n{DEVICE}: {len(notes) - 3 - len(fails)} checks passed, {len(fails)} failed")
    sys.exit(1 if fails else 0)


asyncio.run(main())
