"""Run the offline examples and publish their exact steps, source and exercise notebooks."""
from pathlib import Path
import ast
import json
import runpy

ROOT = Path(__file__).resolve().parents[1]
TARGET = ROOT / "dist" / "voyage" / "notebooks"


def cell(kind, name, body):
    block = dict(cell_type=kind, id=name, metadata={}, source=body.splitlines(keepends=True))
    if kind == "code":
        block.update(execution_count=None, outputs=[])
    return block


def notebook(key, entry, source, sources):
    """Build an exercise without silently running the reference answer."""
    before_checks, after_checks = source.split("\ndef verify():", 1)
    checks = "\ndef verify():" + after_checks.split('\nif __name__ == "__main__":')[0]
    exercise = []
    for line in before_checks.splitlines():
        if line.endswith("# 练习行"):
            indent = line[:len(line) - len(line.lstrip())]
            line = indent + 'raise NotImplementedError("在此补上一行，再运行检查")  # TODO'
        exercise.append(line)
    work = "\n".join(exercise).strip() + "\n"
    if work.count("NotImplementedError") != 1:
        raise ValueError("Each workshop needs one exercise line: " + key)
    result = "verify()\nprint('断言通过。再改一项条件，验证你的解释。')"
    trial = 'for name in CASES:\n    print(name)\n    pprint(run(name), sort_dicts=False)'
    refs = '\n'.join('- [{}]({})'.format(*sources[k]) for k in entry['sources'])
    cells = [
        cell("markdown", key+"-brief", f"# {entry['title']}\n\n{entry['question']}\n\n{entry['premise']}\n\n"
             "这是基于模拟数据的 Python 3.10+ 练习，仅使用标准库。请先运行定义，再执行检查。"
             "第一次看到 NotImplementedError，回到标有 TODO 的一行补完并重跑。配套 .py 文件含参考实现。\n\n"
             f"## 要保持的条件\n\n{entry['invariant']}\n\n## 你的任务\n\n{entry['task']}"),
        cell("code", key+"-exercise", work),
        cell("markdown", key+"-predict", "## 先写下预测\n\n什么输入会让一个看起来合理的实现出错？"),
        cell("code", key+"-tests", checks.strip()+"\n\n"+result),
        cell("markdown", key+"-run", "## 观察执行记录\n\n"+entry['guide']),
        cell("code", key+"-trace", trial),
        cell("markdown", key+"-extension", f"## 自己设计对照\n\n{entry['stretch']}\n\n"
             f"## 证据的边界\n\n{entry['limit']}\n\n## 继续阅读\n\n{refs}")
    ]
    for item in cells:
        if item["cell_type"] == "code":
            compile(''.join(item["source"]), f"{key}.ipynb", "exec")
    return dict(nbformat=4, nbformat_minor=5, metadata={
        "kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
        "language_info": {"name": "python", "file_extension": ".py"}
    }, cells=cells)


def build(entries, sources):
    TARGET.mkdir(exist_ok=True, parents=True)
    for key, entry in entries.items():
        file = ROOT / "examples" / "voyage" / (key + ".py")
        source = file.read_text(encoding="utf-8")
        module = runpy.run_path(str(file))
        module["verify"]()
        runs = {name: module["run"](name) for name in module["CASES"]}
        functions = {node.name: [node.lineno, node.end_lineno] for node in ast.parse(source).body
                     if isinstance(node, ast.FunctionDef)}
        for steps in runs.values():
            for function, label, payload in steps:
                if function not in functions or not label or not isinstance(payload, dict):
                    raise ValueError("Unresolvable trace in "+file.name)
        if not 0 <= entry['focus'] < len(runs):
            raise ValueError("Invalid initial scenario in "+file.name)
        doc = notebook(key, entry, source, sources)
        (TARGET / (key + ".ipynb")).write_text(
            json.dumps(doc, indent=1, ensure_ascii=False, allow_nan=False) + "\n", encoding="utf-8")
        (TARGET / (key + ".py")).write_text(source, encoding="utf-8")
        entry.update(code=source.splitlines(), functions=functions, runs=runs)
    return entries
