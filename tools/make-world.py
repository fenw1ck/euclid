"""Make the Euclid game's one fixed building (world.js), v3 (2 Dec 2026).

The house is the book, room by room:
  - The front doors hold one lock, 1.1. It opens room 1.
  - Each room holds the next three locks in the book's order, in its walls. Room 1 holds 2, 3 and 4.
  - A lock whose number is prime (2, 3, 5, 7, ... 47) opens no room: behind it is an alcove one cell deep, and when it
    is solved its door gives way to that proposition's statue (game: STATUE doors). Every other lock opens a room of
    its own, named by the lock (room ids are lock numbers; the game shows them numbered in the order you reach them).
  - The spine (3 Dec 2026): the next three locks go to the room behind the last lock just handed out, so solving 1 to 48
    in order never walks more than one doorway from one lock room to the next (16 doorways in all; it was 40, with walks
    of up to 6, when rooms were filled breadth-first, in the order of the locks that open them).
    Once lock 48 is handed out, the rooms opened after that hold no locks: they are the house's kitchens, greenhouses
    (shops) and bedrooms to explore.
  - 48 opens the observatory, the last room.
Every room is a kitchen, greenhouse, bedroom, library or hall (corridor); there are no rooms between rooms.
Laid out on a grid of 3 m cells, x east, y south; each new room shares a wall with the room whose lock opens it, with the
doorway in that wall. Rooms are fixed by SEED; change it and every player gets a new building.
Run from the repo root: python3 tools/make-world.py world.js
"""
import json, random, sys

SEED = 11
PRIMES = {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47}
LAST = 48
KINDS = ["corridor", "library", "bedroom", "kitchen", "greenhouse"]
SIZES = {"corridor": [(1, 3), (1, 4), (2, 4)], "library": [(2, 3), (2, 4), (3, 3)], "bedroom": [(2, 2), (2, 3), (3, 3)],
         "kitchen": [(2, 2), (2, 3)], "greenhouse": [(2, 3), (3, 3), (2, 4)]}
# rooms that hold locks; and the rooms after the book is handed out (the house to explore)
W_LOCK = {"corridor": .3, "library": .34, "bedroom": .18, "kitchen": .1, "greenhouse": .08}
W_FREE = {"corridor": .04, "library": .08, "bedroom": .24, "kitchen": .32, "greenhouse": .32}
SIDES = [(0, -1), (0, 1), (-1, 0), (1, 0)]


def build(seed):
    R = random.Random(seed)
    rooms, occ, used, ways, doors = {}, {}, set(), set(), {}

    def cells_of(x, y, w, h): return [(x + i, y + j) for i in range(w) for j in range(h)]

    def put(rid, x, y, w, h, kind):
        cs = cells_of(x, y, w, h)
        for c in cs: occ[c] = rid
        rooms[rid] = {"kind": kind, "x": x, "y": y, "w": w, "h": h, "cells": cs, "hosts": []}

    def door(a, ca, b, cb):
        d = (cb[0] - ca[0], cb[1] - ca[1])
        used.add((ca, d)); used.add((cb, (-d[0], -d[1])))
        ways.add(tuple(sorted((a, b))))
        doors[f"{a}>{b}"] = {"c": list(ca), "d": list(d)}
        doors[f"{b}>{a}"] = {"c": list(cb), "d": [-d[0], -d[1]]}

    def attach(parent, rid, kind, sizes):
        P = rooms[parent]
        for _ in range(300):
            w, h = R.choice(sizes)
            if R.random() < .5: w, h = h, w
            s = R.choice("NSWE")
            if s in "NS":
                x = R.randint(P["x"] - w + 1, P["x"] + P["w"] - 1); y = P["y"] - h if s == "N" else P["y"] + P["h"]
            else:
                y = R.randint(P["y"] - h + 1, P["y"] + P["h"] - 1); x = P["x"] - w if s == "W" else P["x"] + P["w"]
            cs = cells_of(x, y, w, h)
            if any(c in occ for c in cs) or any(c[0] < 1 for c in cs): continue   # x 0 is the front, outside
            sh = [(c, (c[0] + d[0], c[1] + d[1])) for c in P["cells"] for d in SIDES
                  if (c[0] + d[0], c[1] + d[1]) in cs and (c, d) not in used]
            if not sh: continue
            put(rid, x, y, w, h, kind)
            ca, cb = R.choice(sh); door(parent, ca, rid, cb)
            return True
        return False

    def pick(W):
        r, acc = R.random(), 0
        for k, w in W.items():
            acc += w
            if r < acc: return k
        return "corridor"

    put(1, 1, 0, 2, 3, "library")
    doors["1>0"] = {"c": [1, 1], "d": [-1, 0]}; ways.add((0, 1)); used.add(((1, 1), (-1, 0)))
    order, nxt = [1], 2          # rooms in the order their locks open them; the next lock to hand out
    spine, last_room = [1], 1    # the room that takes the next three locks: behind the last lock just handed out
    while spine:
        r = spine.pop()
        for _ in range(3):
            if nxt > LAST: break
            n = nxt; nxt += 1
            if n in PRIMES:
                ok = attach(r, n, "alcove", [(1, 1)])
            elif n == LAST:
                ok = attach(r, n, "library", [(3, 3)])
            else:
                ok = attach(r, n, pick(W_LOCK), SIZES["library"])
            if not ok: return None
            rooms[r]["hosts"].append(n)
            if n not in PRIMES and n != LAST: order.append(n); last_room = n
        if nxt <= LAST:
            if last_room == r: return None
            spine.append(last_room)
    # the rooms opened after the book was handed out take the house's other kinds
    for r in order:
        if not rooms[r]["hosts"] and r != LAST: rooms[r]["kind"] = pick(W_FREE)
    return rooms, ways, doors, order


best = None
for s in range(SEED, SEED + 2000):
    out = build(s)
    if not out: continue
    rooms, ways, doors, order = out
    kinds = [rooms[r]["kind"] for r in order]
    if kinds.count("kitchen") < 5 or kinds.count("greenhouse") < 5 or kinds.count("library") + kinds.count("bedroom") < 10: continue
    xs = [c[0] for r in rooms.values() for c in r["cells"]]; ys = [c[1] for r in rooms.values() for c in r["cells"]]
    area = (max(xs) - min(xs) + 1) * (max(ys) - min(ys) + 1)
    if best is None or area < best[0]: best = (area, s, out)
    if s - SEED > 300 and best: break
if not best: sys.exit("no building found")
area, s, (rooms, ways, doors, order) = best
xs = [c[0] for r in rooms.values() for c in r["cells"]]; ys = [c[1] for r in rooms.values() for c in r["cells"]]
ox, oy = 1 - min(xs) + 1, 1 - min(ys)
W, H = max(xs) + ox + 2, max(ys) + oy + 2
host = {n: r for r in rooms for n in rooms[r]["hosts"]}; host[1] = 0
outr = {}
for rid, r in sorted(rooms.items()):
    o = {"lock": True, "kind": r["kind"], "cells": [[x + ox, y + oy] for x, y in r["cells"]], "host": host[rid]}
    if r["hosts"]: o["hosts"] = r["hosts"]
    if rid in order: o["no"] = order.index(rid) + 1
    if rid == LAST: o["no"] = len(order) + 1
    if rid in PRIMES: o["statue"] = True
    outr[str(rid)] = o
outd = {k: {"c": [v["c"][0] + ox, v["c"][1] + oy], "d": v["d"]} for k, v in doors.items()}
world = {"v": 3, "seed": s, "cell": 3, "w": W, "h": H, "start": 1, "rooms": outr,
         "ways": sorted([list(w) for w in ways]), "doors": outd}
dst = sys.argv[1] if len(sys.argv) > 1 else "world.js"
with open(dst, "w") as f:
    f.write("/* The Euclid game's building: one fixed plan for every player. Made by tools/make-world.py; do not edit by hand. */\n")
    f.write("window.WORLD=" + json.dumps(world, separators=(",", ":")) + ";\n")
print(f"seed {s}: grid {W}x{H}, rooms {len(order)}, alcoves {len(PRIMES)}")
print("kinds:", {k: sum(1 for r in order if rooms[r]['kind'] == k) for k in KINDS})
print("rooms (no: id holds):", [(rooms[r].get('no', order.index(r) + 1), r, rooms[r]['hosts']) for r in order][:12])
