"""Write items.csv, the table of every item in the game, and a picture of each item in icons/items/.

Run from the repository folder:  python3 tools/make-items.py          (pictures only; keeps items.csv)
                                  python3 tools/make-items.py --table  (also rewrites items.csv from the code)
Needs Python Playwright and Chrome or Chromium (set CHROME=/path/to/chrome if Playwright's own browser is missing).

items.csv is the game's source for item names, kinds, descriptions, prices and attributes (2 Dec 2026): the game
reads it when it starts (game/base.js, loadItemsCSV) and falls back to the list in the code if it cannot. So edit
items.csv, not the code. --table rebuilds the table from the code and would undo edits made to the table: it is
for the first build, or after adding many items in code.

Columns
  id            the game's name for the item (never shown; do not change it)
  name          shown name
  image         picture of the item (icons/items/<id>.png)
  kind          scroll, necklace, sword, boots, cape, gloves, crown, shirt, pants, treasure, tool, potion, shield,
                pack, soil, container, food, flower, weapon, fuel
  description   shown on the item's card
  attributes    key=value pairs, separated by ';' (see ATTR below)
  levels        where it can turn up: any; low (rooms 1-30), mid (20-40), high (30-48); or a fixed place
  rooms         how often it turns up by room type (corridor, library, bedroom, greenhouse, kitchen); blank = its kind's usual
  consumable    yes if using it uses it up
  ingredient    yes if it goes into cooking
  buy price     coins at the statue shop
  sale price    coins the statue pays for it (half the buy price, rounded down, unless changed here)
"""
import asyncio, csv, os, pathlib, sys, base64
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
ATTR = {"fire": "fire immunity (0-1)", "poison": "poison immunity (0-1)", "regen": "health healed a minute", "speed": "walking speed",
        "cut": "share of a door's vines withered", "ghost": "minutes safe from traps", "hits": "blows taken before it breaks",
        "heal": "health restored", "hp": "health when eaten", "slots": "bag size", "use": "can be used", "find": "found once (boots order)",
        "dmg": "damage", "reach": "reach in metres", "dur": "uses before it breaks"}

JS = r"""async()=>{
 const ids=[...ITEMS.map(i=>i.id),"chest","potato-red","potato-purple","potato-brown","potato-baked","burnt","firewood"];
 for(const p of PLANTS.list){const H=PLANTS.harvest(p);if(!H||H.tuber)continue;ids.push("produce-"+p.id);if(H.ingredient)ids.push("cooked-"+p.id)}
 for(const r of EN.cook.RECIPES)ids.push("dish-"+r.id);
 for(const w of EN.combat.allWeapons())ids.push(w);for(const w of Object.keys(EN.combat.SPECIAL||{}))ids.push(w);
 const TIER={low:"low (rooms 1-30)",mid:"mid (rooms 20-40)",high:"high (rooms 30-48)"},rows=[];
 const cv=document.createElement("canvas");cv.width=cv.height=96;const g=cv.getContext("2d");
 for(const id of [...new Set(ids)]){const it=itemById(id);if(!it)continue;
  const at=[];for(const k of ["fire","poison","regen","speed","cut","ghost","hits","heal","hp","slots","use","find","dur"])if(it[k]!=null&&it[k]!==0)at.push(k+"="+it[k]);
  const w=it.kind==="weapon"&&EN.combat.weapon(id);if(w){at.unshift("dmg="+w.dmg,"reach="+w.reach)}
  let lv=it.tier?TIER[it.tier]:"any";if(it.find)lv=["","hall 3 (behind the far statue)","hall 15, after the sandals","hall 30, after the boots"][it.find]||"one find";
  if(id==="bronze-ax")lv="by the front doors";if(it.kind==="pack")lv="statue shop only";if(/^(produce|potato-(red|purple|brown))/.test(id))lv="greenhouse harvest";
  if(/^(cooked|dish)-|^potato-baked$|^burnt$/.test(id))lv="cooking";if(id==="firewood")lv="cut trees; statue shop";
  const rw=ITEMROOMS[id];const rooms=rw?Object.entries(rw).map(([k,v])=>k+"="+v).join("; "):"";
  const cons=["potion","soil","scroll","food","fuel"].includes(it.kind)?"yes":"no";
  g.clearRect(0,0,96,96);let img="";try{ITEMART.draw(g,id,48,86,72,{seed:3});img=cv.toDataURL("image/png")}catch(e){}
  rows.push({id,name:it.name,kind:it.kind,description:it.desc||"",attributes:at.join("; "),levels:lv,rooms,consumable:cons,ingredient:it.ingredient?"yes":"no",buy:it.price||0,sale:Math.floor((it.price||0)/2),img})}
 return rows}"""

async def main():
    table = "--table" in sys.argv
    async with async_playwright() as p:
        exe = os.environ.get("CHROME")
        b = await (p.chromium.launch(executable_path=exe) if exe else p.chromium.launch())
        pg = await b.new_page(viewport={"width": 800, "height": 600})
        await pg.add_init_script("localStorage.clear()")
        await pg.goto((ROOT / "game.html").as_uri())
        await pg.wait_for_function("typeof ITEMART!=='undefined'&&typeof EN!=='undefined'&&typeof itemById==='function'")
        rows = await pg.evaluate(JS)
        await b.close()
    d = ROOT / "icons" / "items"
    d.mkdir(parents=True, exist_ok=True)
    for r in rows:
        if r["img"]:
            (d / f"{r['id']}.png").write_bytes(base64.b64decode(r["img"].split(",", 1)[1]))
    print(f"wrote {sum(1 for r in rows if r['img'])} pictures in icons/items/")
    if table or not (ROOT / "items.csv").exists():
        with open(ROOT / "items.csv", "w", newline="") as f:
            w = csv.writer(f)
            w.writerow(["id", "name", "image", "kind", "description", "attributes", "levels", "rooms", "consumable", "ingredient", "buy price", "sale price"])
            for r in rows:
                w.writerow([r["id"], r["name"], f"icons/items/{r['id']}.png" if r["img"] else "", r["kind"], r["description"], r["attributes"],
                            r["levels"], r["rooms"], r["consumable"], r["ingredient"], r["buy"], r["sale"]])
        print(f"wrote items.csv, {len(rows)} items")

asyncio.run(main())
