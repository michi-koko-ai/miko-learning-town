"""推理岛 · 验证单头因果注意力的增量计算。仅用 Python 标准库。"""
from math import exp, sqrt, isclose
from pprint import pprint

TOKENS = {"今": (1.0, 0.0), "昨": (-1.0, 0.0), "天": (0.0, 1.0),
          "东": (1.0, 2.0), "线": (2.0, -1.0)}
CASES = {
    "完整前缀": ("今天东线", False),
    "不同输入重新计算": ("昨天东线", False),
    "误用另一个前缀": ("昨天东线", True),
}


def project(token):
    # 三个固定线性映射。省略位置编码、归一化及后续网络层。
    x, y = TOKENS[token]
    return (x, y), (x + y, y), (y - x, x + 2 * y)


def attention(query, keys, values):
    scores = [(query[0] * x + query[1] * y) / sqrt(2) for x, y in keys]
    peak = max(scores)
    mass = [exp(z - peak) for z in scores]
    denominator = sum(mass)
    weights = [p / denominator for p in mass]  # 练习行
    value = [sum(w * v[i] for w, v in zip(weights, values)) for i in (0, 1)]
    return value, weights


def dense(prefix):
    # 每次都重算整个前缀的全部因果行。
    q, k, v = zip(*(project(t) for t in prefix))
    return [attention(query, k[:i+1], v[:i+1])[0] for i, query in enumerate(q)]


def run(case):
    text, bad_cache = CASES[case]
    steps, keys, values = [], [], []
    full_pairs = incremental_pairs = 0
    for n, token in enumerate(text, 1):
        q, k, v = project(token)
        if bad_cache and n == 1:
            # 故障注入。查询读的是「昨」，键和值却从「今」的缓存取出。
            _, k, v = project("今")
        keys.append(k)
        values.append(v)
        ref = dense(text[:n])[-1]
        out, weights = attention(q, keys, values)
        full_pairs += n * (n + 1) // 2
        incremental_pairs += n
        error = max(abs(a - b) for a, b in zip(ref, out))
        steps.append(("attention", f"前缀 {text[:n]}", {
            "weights": [round(w, 5) for w in weights],
            "last_from_full": [round(x, 5) for x in ref],
            "last_from_cache": [round(x, 5) for x in out],
            "max_abs_error": round(error, 8)}))
    steps.append(("dense", "累计有效点积对数", {
        "recompute_all_rows": full_pairs, "append_one_row": incremental_pairs,
        "all_match": all(t[2]["max_abs_error"] < 1e-7 for t in steps)}))
    return steps


def verify():
    first = run("完整前缀")[-1][2]
    assert first == {"recompute_all_rows": 20, "append_one_row": 10, "all_match": True}
    assert run("不同输入重新计算")[-1][2]["all_match"]
    assert not run("误用另一个前缀")[-1][2]["all_match"]
    value, w = attention((0, 0), [(1, 0), (1, 1)], [(2, 3), (0, 1)])
    assert isclose(sum(w), 1.0) and value == [1.0, 2.0]
    value, w = attention((1, 0), [(1, 0), (0, 1)], [(2, 3), (0, 1)])
    assert isclose(w[0], 1 / (1 + exp(-1 / sqrt(2))))


if __name__ == "__main__":
    verify()
    for name in CASES:
        print(name)
        pprint(run(name), sort_dicts=False)
