"""记忆岛 · 同一条备注经过更正、撤回与迟到写入，会留下什么？"""
from pprint import pprint

# 主体、用户改动、提交时复核、读取时复核
CASES = {
    "先更正，后写回": ("Michi", "北港", True, True),
    "撤回后旧作业复活": ("Michi", None, False, False),
    "只保护读取": ("Michi", None, False, True),
    "检查提交与读取": ("Michi", None, True, True),
    "换成 Koko 查看": ("Koko", "北港", True, True),
}


def current(source, copy):
    """为同一条寄送偏好检查出处、版本与使用许可。"""
    if not source["allowed"] or copy is None:
        return False
    fields = ("owner", "purpose", "id", "version")
    return all(copy.get(k) == source[k] for k in fields)  # 练习行


def publish(source, old_job, check):
    # 模拟一次原子「核对并发布」。生产中应避免核对与写入之间再次发生修改。
    if check and not current(source, old_job):
        return None
    return dict(old_job)


def lookup(source, summary, actor, check):
    # 即使移除版本检查，身份隔离也仍保留。
    if source["owner"] != actor:
        return "无权读取"
    if summary and (not check or current(source, summary)):
        return summary["address"]
    return source["address"] if source["allowed"] else "无可用记录"


def run(case):
    actor, corrected, commit_check, read_check = CASES[case]
    source = dict(owner="Michi", purpose="寄送", id="P9",
                  version=1, allowed=True, address="南港")
    summary = dict(source)
    job = dict(source)
    steps = [("run", "01:00 整理任务读取 v1", dict(job))]
    source.update(version=2, allowed=corrected is not None, address=corrected)
    steps.append(("run", "01:02 更正或撤回", dict(source)))
    if not current(source, summary):
        summary = None
    steps.append(("current", "01:03 旧摘要清除", {"summary": summary}))
    summary = publish(source, job, commit_check)
    steps.append(("publish", "01:05 作业到达", {"published": summary is not None}))
    value = lookup(source, summary, actor, read_check)
    steps.append(("lookup", "01:06 新会话读取", {"actor": actor, "answer": value,
                                           "stale_copy": summary is not None and not current(source, summary)}))
    return steps


def verify():
    outcomes = [run(case)[-1][2] for case in CASES]
    assert [o["answer"] for o in outcomes] == ["北港", "南港", "无可用记录", "无可用记录", "无权读取"]
    assert [o["stale_copy"] for o in outcomes] == [False, True, True, False, False]
    s = dict(owner="Michi", purpose="寄送", id="P9", version=1, allowed=True)
    assert current(s, s.copy())
    for k in ("owner", "purpose", "id", "version"):
        assert not current(s, {**s, k: "其他"})


if __name__ == "__main__":
    verify()
    for name in CASES:
        print(name)
        pprint(run(name), sort_dicts=False)
