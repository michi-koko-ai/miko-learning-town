"""评测岛 · 从每题五次的成功计数计算两种通过率，逐题汇总。"""
from itertools import combinations
from math import comb, isclose
from pprint import pprint

# 每个列表元素是某一独立任务在五次运行里成功的次数。
CASES = {
    "只看其中一次": ([5, 3, 2, 0], 1),
    "同样的任务抽两次": ([5, 3, 2, 0], 2),
    "同样的任务抽三次": ([5, 3, 2, 0], 3),
    "成败集中在不同题": ([5, 5, 0, 0], 2)
}


def pass_rates(successes, total, k):
    if not 0 <= successes <= total or not 1 <= k <= total:
        raise ValueError("样本数量不合法")
    denominator = comb(total, k)
    none = comb(total - successes, k) / denominator
    all_ok = comb(successes, k) / denominator  # 练习行
    return 1 - none, all_ok


def run(case):
    counts, k = CASES[case]
    events = []
    rows = [pass_rates(c, 5, k) for c in counts]
    for n, (c, (any_ok, all_ok)) in enumerate(zip(counts, rows), 1):
        events.append(("pass_rates", f"任务 {n} · 抽 {k} 次", {
            "wins": c, "trials": 5, "any": round(any_ok, 5), "all": round(all_ok, 5)}))
    average = sum(counts) / (len(counts) * 5)
    events.append(("run", "对任务等权平均", {
        "mean_single": average,
        "at_least_one": round(sum(p[0] for p in rows) / len(rows), 5),
        "every_time": round(sum(p[1] for p in rows) / len(rows), 5),
        "pooled_power_for_comparison": average ** k}))
    return events


def verify():
    # 用穷举验证计数公式，独立于组合数实现。
    for c in range(6):
        flags = [True] * c + [False] * (5 - c)
        for k in range(1, 6):
            samples = list(combinations(flags, k))
            one, every = pass_rates(c, 5, k)
            assert isclose(one, sum(map(any, samples)) / len(samples))
            assert isclose(every, sum(map(all, samples)) / len(samples))
    assert run("成败集中在不同题")[-1][2]["every_time"] == 0.5
    assert run("同样的任务抽两次")[-1][2]["every_time"] == 0.35


if __name__ == "__main__":
    verify()
    for name in CASES:
        print(name)
        pprint(run(name), sort_dicts=False)
