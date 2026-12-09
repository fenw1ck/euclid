"""Fewest moves for each dish-puzzle level (game/hanoi.js HANLV), by breadth-first search; None = cannot be done.
Run: python3 tools/solve-dishes.py  (8 Dec 2026: the balance-shelf idea could not be done with this goal, so it was left out)"""
from collections import deque
def solve(nd,target=None,bal=None):
    start=(tuple(range(nd,0,-1)),(),())
    def goal(s):
        for i,p in enumerate(s):
            if p==(nd,):
                for j,q in enumerate(s):
                    if j!=i and len(q)==nd-1 and (target is None or j==target): return True
        return False
    seen={start:0};dq=deque([start])
    while dq:
        s=dq.popleft()
        if goal(s): return seen[s]
        for a in range(3):
            if not s[a]: continue
            d=s[a][-1]
            for b in range(3):
                if a==b or (s[b] and s[b][-1]<d): continue
                t=list(map(list,s));t[a].pop();t[b].append(d);t=tuple(map(tuple,t))
                if bal is not None and abs(len(t[0])-len(t[2]))>bal: continue
                if t not in seen: seen[t]=seen[s]+1;dq.append(t)
    return None
for lv,(nd,tg,bal) in enumerate([(4,None,None),(5,None,None),(5,2,None),(5,None,2),(6,2,2),(7,2,2),(5,None,1),(6,2,3)]):
    print(lv,nd,tg,bal,solve(nd,tg,bal))
print("--- right-heavy rule: len(right)-len(left) <= k")
def solve2(nd,target=None,k=None):
    start=(tuple(range(nd,0,-1)),(),())
    def goal(s):
        for i,p in enumerate(s):
            if p==(nd,):
                for j,q in enumerate(s):
                    if j!=i and len(q)==nd-1 and (target is None or j==target): return True
        return False
    seen={start:0};dq=deque([start])
    while dq:
        s=dq.popleft()
        if goal(s): return seen[s]
        for a in range(3):
            if not s[a]: continue
            d=s[a][-1]
            for b in range(3):
                if a==b or (s[b] and s[b][-1]<d): continue
                t=list(map(list,s));t[a].pop();t[b].append(d);t=tuple(map(tuple,t))
                if k is not None and len(t[2])-len(t[0])>k: continue
                if t not in seen: seen[t]=seen[s]+1;dq.append(t)
    return None
for nd in [5,6,7]:
    for tg in [None,1,2]:
        print(nd,tg,[solve2(nd,tg,k) for k in [0,1,2]])
print("--- adjacent only")
def solve3(nd,target=None,adj=False):
    start=(tuple(range(nd,0,-1)),(),())
    def goal(s):
        for i,p in enumerate(s):
            if p==(nd,):
                for j,q in enumerate(s):
                    if j!=i and len(q)==nd-1 and (target is None or j==target): return True
        return False
    seen={start:0};dq=deque([start])
    while dq:
        s=dq.popleft()
        if goal(s): return seen[s]
        for a in range(3):
            if not s[a]: continue
            d=s[a][-1]
            for b in range(3):
                if a==b or (s[b] and s[b][-1]<d) or (adj and abs(a-b)>1): continue
                t=list(map(list,s));t[a].pop();t[b].append(d);t=tuple(map(tuple,t))
                if t not in seen: seen[t]=seen[s]+1;dq.append(t)
    return None
for nd in [4,5,6]:
    print(nd,"target2",solve3(nd,2),"adj",solve3(nd,None,True),"adj+target2",solve3(nd,2,True))
