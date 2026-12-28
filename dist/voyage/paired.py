"""用 Python 3.10+ 复算 SWE-bench Verified 的两次历史提交。无需第三方包。

把 paired.csv 放在脚本旁，运行 python3 paired.py。可在末尾加 --complete
对两边都留有日志的题目做敏感性分析。--repo sphinx-doc/sphinx 只看一个仓库。
若需和原文件核对，按下列两个目录名分别保存上游 results 下的 results.json 和
resolved_by_repo.json，传入 --verify 这两个目录的父目录。程序不会发起网络请求。

题号来自 princeton-nlp/SWE-bench_Verified 的 test 切分
数据版本 c104f840cc67f8b6eec6f759ebc8b2693d585d4a
结果来自 https://github.com/SWE-bench/experiments/tree/40f164d5b8f1d249bf95a6df8b74b577fd8e519d/evaluation/verified
本脚本只重算已公布的数据。测试环境、预算、模型输出等没有在这里重跑。
"""
from argparse import ArgumentParser
from collections import Counter, defaultdict
import csv
import json
from pathlib import Path
from statistics import mean
import re

RUNS = ("20250522_sweagent_claude-4-sonnet-20250514", "20250524_openhands_claude_4_sonnet")
KEYS = ("swe_agent", "open_hands")


def repo(key):
    return key.rsplit("-", 1)[0].replace("__", "/")


def load(source):
    table = {}
    with source.open(encoding="utf-8", newline="") as file:
        for row in csv.DictReader(file):
            i = row["instance_id"]
            flags = tuple(row[key] for key in KEYS)
            if not re.fullmatch(r"[a-z0-9-]+__[a-z0-9-]+-[0-9]+", i) or i in table:
                raise ValueError(f"题号格式错误或重复 {i}")
            if set(flags) - {"not_listed", "no_logs", "resolved"}:
                raise ValueError(f"未知标签 {flags}")
            table[i] = flags
    return table


def verify(table, parent):
    """按题号做集合比较，再单独比较分仓库汇总。"""
    for index, run in enumerate(RUNS):
        folder = parent / run
        if (folder / "results").is_dir():
            folder = folder / "results"
        raw = json.loads((folder / "results.json").read_text(encoding="utf-8"))
        by_repo = json.loads((folder / "resolved_by_repo.json").read_text(encoding="utf-8"))
        if raw["no_generation"]:
            raise ValueError("提交中的 no_generation 记录需要单独处理")
        for status in ("resolved", "no_logs"):
            observed = [q for q, flags in table.items() if flags[index] == status]
            if sorted(observed) != sorted(raw[status]):
                raise ValueError(f"{run} 逐题清单不一致 · {status}")
        counts = defaultdict(lambda: dict(resolved=0, total=0))
        for q, flags in table.items():
            group = counts[repo(q)]
            group["total"] += 1
            group["resolved"] += flags[index] == "resolved"
        if counts != by_repo:
            raise ValueError(f"{run} 分仓库汇总不一致")
        print(run, "与原始清单和汇总吻合")


def paired(table, group=None, complete=False):
    records = [flags for q, flags in table.items() if (group is None or group == repo(q))
               and not (complete and "no_logs" in flags)]
    if not records:
        raise ValueError("没有符合条件的记录")
    # 只比较是否出现在 resolved。缺日志的记录不等于已证实失败。
    cells = Counter((a == "resolved", b == "resolved") for a, b in records)
    both, a_only, b_only, neither = (cells[x] for x in [(1, 1), (1, 0), (0, 1), (0, 0)])
    n = len(records)
    return dict(total=n, both=both, a_only=a_only, b_only=b_only, neither=neither,
                disagreement=a_only+b_only, rate_a=(both+a_only)/n,
                rate_b=(both+b_only)/n, delta_pp=100*(b_only-a_only)/n)


def check(table):
    count = paired(table)
    actual = tuple(count[k] for k in ("total", "both", "a_only", "b_only", "neither"))
    if actual != (500, 306, 27, 46, 121):
        raise ValueError("教学快照与历史数据不同")
    missing = [(q, flags) for q, flags in table.items() if "no_logs" in flags]
    if missing != [("psf__requests-1142", ("resolved", "no_logs"))]:
        raise ValueError("检查日志缺口")
    if len(set(map(repo, table))) != 12:
        raise ValueError("检查仓库总数")


def main():
    parser = ArgumentParser(description=__doc__)
    local = Path(__file__).with_suffix(".csv")
    repo_csv = local.parent.parent.parent / "src" / "voyage" / "paired.csv"
    default = local if local.exists() or not repo_csv.exists() else repo_csv
    parser.add_argument("--csv", type=Path, default=default)
    parser.add_argument("--verify", type=Path, help="已下载的两组原始结果所在的目录")
    parser.add_argument("--repo", help="只看指定仓库，例如 sphinx-doc/sphinx")
    parser.add_argument("--complete", action="store_true", help="从两边同时排除缺日志的样本")
    args = parser.parse_args()
    if not args.csv.is_file():
        parser.error("请把 paired.csv 和脚本放在同一目录，或用 --csv 指明数据文件的位置")
    table = load(args.csv)
    check(table)
    if args.verify:
        verify(table, args.verify)
    groups = sorted(set(map(repo, table)))
    if args.repo and args.repo not in groups:
        parser.error("仓库应为 " + ", ".join(groups))
    selected = paired(table, args.repo, args.complete)
    print("A 为 SWE-agent，B 为 OpenHands。以逐题 resolved 清单为准。")
    print(json.dumps(selected, ensure_ascii=False, indent=2))
    if not args.repo:
        series = [paired(table, g, args.complete) for g in groups]
        print("每道题等权的差值", round(selected["delta_pp"], 3), "个百分点")
        print("每个仓库等权的差值", round(mean(x["delta_pp"] for x in series), 3), "个百分点")
    print("no_logs 在完整题集里只表示未列入解决清单。用 --complete 可对照分母的变化。")


if __name__ == "__main__":
    main()
