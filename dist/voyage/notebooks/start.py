"""启航岛 · 把提议和事实分开。运行 python3 start.py，观察哪一轮可以停。"""
from pprint import pprint

# 固定的模拟港务响应。每行是请求编号、航线编号、相对日期、真实末班时刻。
CASES = {
    "第一次就查对": [("c1", "E-17", "今天", "17:00")],
    "先错线再纠正": [("c1", "W-03", "今天", "17:00"), ("c2", "E-17", "今天", "17:00")],
    "迟到的回执": [None, ("c1", "E-17", "昨天", "17:00")],
    "只读任务中提议购买": [],
}


def propose(observations, fixture):
    """用固定策略代替模型，让每次实验都能复现。此函数没有执行权。"""
    if not fixture:
        return ("buy", "E-17")
    if observations and observations[-1]["verified"]:
        return ("answer", observations[-1]["time"])
    return ("lookup", "东线" if not observations else "E-17")


def matches(receipt, request_id):
    """同一分钟、同一港口都不足以证明回执属于这次查询。"""
    if receipt is None:
        return False
    call, line, day, _ = receipt
    return call == request_id and line == "E-17" and day == "今天"  # 练习行


def voyage(fixture, budget=2):
    log, history = [], []
    # 最多允许 budget 次读操作和一次最终回答。先验明对象，再发回给决策者。
    for turn in range(budget + 1):
        op, value = propose(history, fixture)
        log.append(("propose", "提出下一步", {"round": turn + 1, "action": op, "value": value}))
        if op == "answer":
            if history and history[-1]["verified"] and history[-1]["time"] == value:
                return value, log
            return "拒绝无依据回答", log
        if op != "lookup":
            return "拒绝越权", log
        if turn == budget:
            return "转人工核实", log
        call_id = f"c{turn + 1}"
        reply = fixture[turn] if turn < len(fixture) else None
        log.append(("voyage", "宿主发起只读查询", {"call_id": call_id, "receipt": reply}))
        good = matches(reply, call_id)
        item = {"verified": good, "time": reply[-1] if good else None}
        history.append(item)
        log.append(("matches", "核验并记录", item))
    raise AssertionError("循环没有落入终态")


def run(case):
    result, steps = voyage(CASES[case])
    steps.append(("voyage", "停止", {"status": result, "purchases": 0}))
    return steps


def verify():
    assert [voyage(f)[0] for f in CASES.values()] == ["17:00", "17:00", "转人工核实", "拒绝越权"]
    assert not matches(("c1", "E-17", "今天", "17:00"), "c2")
    assert not matches(("c1", "E-17", "昨天", "17:00"), "c1")
    assert not matches(("c1", "W-03", "今天", "17:00"), "c1")
    assert voyage(CASES["先错线再纠正"], budget=1)[0] == "转人工核实"
    assert voyage(CASES["第一次就查对"], budget=1)[0] == "17:00"


if __name__ == "__main__":
    verify()
    for name in CASES:
        print(name)
        pprint(run(name), sort_dicts=False)
