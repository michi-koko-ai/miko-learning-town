"""协作岛 · 同一张依赖图，改变执行位置数量与调度顺序。"""
from graphlib import TopologicalSorter, CycleError
from pprint import pprint

# 名称 -> (持续秒数, 直接依赖)。先确定港口，查三份资料，汇总后交付。
JOBS = {
    "A": (1, ()), "B": (2, ("A",)), "C": (2, ("A",)),
    "D": (4, ("A",)), "E": (3, ("D",)), "F": (1, ("B", "C", "E")),
}
CASES = {"一个执行位": (1, False), "两个执行位": (2, False),
         "先跑长任务": (2, True), "三个执行位": (3, False)}


def lower_bound(jobs):
    order = TopologicalSorter({key: deps for key, (_, deps) in jobs.items()})
    end = {}
    for name in order.static_order():
        duration, deps = jobs[name]
        ready = max((end[d] for d in deps), default=0)  # 练习行
        end[name] = ready + duration
    return max(end.values(), default=0)


def schedule(jobs, capacity, longest_first):
    if capacity < 1:
        raise ValueError("至少一个执行位")
    bound = lower_bound(jobs)  # 同时检查依赖图是否有环
    now, todo, finished, active = 0, set(jobs), set(), {}
    log = [("lower_bound", "无限资源的下界", {"seconds": bound, "workers": capacity})]
    while todo or active:
        ready = [n for n in todo if set(jobs[n][1]) <= finished]
        ready.sort(key=lambda n: (-jobs[n][0] if longest_first else 0, n))
        started = ready[:capacity - len(active)]
        for name in started:
            active[name] = now + jobs[name][0]
            todo.remove(name)
        log.append(("schedule", f"第 {now} 秒分派", {
            "started": started, "finish_at": dict(active), "waiting": ready[len(started):]}))
        now = min(active.values())
        for name, end in list(active.items()):
            if end == now:
                finished.add(name)
                del active[name]
    log.append(("schedule", "计算完工时间", {"seconds": now, "above_bound": now - bound}))
    return log


def run(case):
    return schedule(JOBS, *CASES[case])


def verify():
    assert lower_bound(JOBS) == 9
    assert [run(c)[-1][2]["seconds"] for c in CASES] == [13, 11, 9, 9]
    assert lower_bound({}) == 0
    try:
        lower_bound({"x": (1, ("y",)), "y": (1, ("x",))})
    except CycleError:
        return
    raise AssertionError("有环时应拒绝排程")


if __name__ == "__main__":
    verify()
    for name in CASES:
        print(name)
        pprint(run(name), sort_dicts=False)
