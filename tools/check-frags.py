"""Check that statue fragments come before the statues that need them (8 Dec 2026).

Solving the locks in book order, a player reaching statue room p has: every heap in rooms 1 to p-1
(fragHeap in game/rooms.js) plus one fragment for each lock solved, 1 to p. That must cover ten
fragments for every statue up to and including p. The totals must also cover every statue.

Run from the repository folder:  python3 tools/check-frags.py
"""
import csv, re, sys

src = open("game/rooms.js", encoding="utf-8").read()
m = re.search(r"const fragHeap=n=>(.*?);\n", src)
expr = m.group(1).replace("||", " or ").replace("&&", " and ")
# turn the JS ternary chain into a Python function
def heap(n):
    if n < 1 or n > 47: return 0
    for cond, val in re.findall(r"n<=(\d+)\?(\d+)", m.group(1)):
        if n <= int(cond): return int(val)
    return int(m.group(1).rsplit(":", 1)[1])

NEED = int(re.search(r"FRAG_NEED=(\d+)", open("game/halls.js", encoding="utf-8").read()).group(1))
# the fifteen statues behind the prime locks (MINDS in game/halls.js), then Euclid's, opened after lock 48
rooms = sorted(int(x) for x in re.findall(r'^\{"room":(\d+)', open("game/halls.js", encoding="utf-8").read(), re.M)) + [48]
ok = True
for k, p in enumerate(rooms, 1):
    have = sum(heap(n) for n in range(1, min(p, 48))) + p
    need = NEED * k
    flag = "ok" if have >= need else "SHORT"
    ok &= have >= need
    print(f"statue {k:2} in room {p:2}: need {need:3}, have {have:3}  {flag}")
total = sum(heap(n) for n in range(1, 48)) + 48
print(f"total fragments {total}, needed {NEED * len(rooms)}")
ok &= total >= NEED * len(rooms)
sys.exit(0 if ok else 1)
