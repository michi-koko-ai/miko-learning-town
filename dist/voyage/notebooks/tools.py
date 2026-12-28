"""工具岛 · 一条订单，一次效果。用内存 SQLite 演示事务前后的中断。"""
import sqlite3
from pprint import pprint

CASES = {
    "回执在途中丢失": ("after_commit", 1),
    "提交之前中断": ("before_commit", 1),
    "同一意图改了数量": ("after_commit", 2),
}


def prepare(db):
    # 操作用 (用户, 意图号) 唯一标识。这个演示的订单只能买固定的 E-17 航线。
    db.execute("""CREATE TABLE orders(
        seq INTEGER PRIMARY KEY, owner TEXT, intent TEXT, qty INTEGER,
        UNIQUE(owner, intent))""")


def place(db, owner, intent, qty, stop=None):
    if type(qty) is not int or not 1 <= qty <= 4:
        raise ValueError("票数应为 1 到 4 的整数")
    with db:
        result = db.execute(
            "INSERT INTO orders(owner,intent,qty) VALUES(?,?,?) "
            "ON CONFLICT(owner,intent) DO NOTHING",
            (owner, intent, qty))
        seq, booked = db.execute(
            "SELECT seq,qty FROM orders WHERE owner=? AND intent=?",
            (owner, intent)).fetchone()
        if booked != qty:
            return "冲突，拒绝复用意图号", seq  # 练习行
        if stop == "before_commit":
            raise TimeoutError("事务回滚")
    if stop == "after_commit":
        raise TimeoutError("已提交，回执丢失")
    return ("创建" if result.rowcount else "返回原单"), seq


def inspect(db):
    return [list(row) for row in db.execute(
        "SELECT seq,owner,intent,qty FROM orders ORDER BY seq")]


def run(case):
    stop, retry_qty = CASES[case]
    db = sqlite3.connect(":memory:")
    try:
        prepare(db)
        steps = [("prepare", "建立订单表", {"unique": ["owner", "intent"]})]
        try:
            place(db, "Michi", "W7", 1, stop)
        except TimeoutError as e:
            steps.append(("place", "中断点", {"caller": "未收到回复", "simulator": str(e)}))
        steps.append(("inspect", "从服务端检查", {"orders": inspect(db)}))
        reply = place(db, "Michi", "W7", retry_qty)
        steps.append(("place", "带相同意图号重试", {"qty": retry_qty, "response": reply}))
        steps.append(("inspect", "核对最终状态", {"orders": inspect(db)}))
        return steps
    finally:
        db.close()


def verify():
    expected = ["返回原单", "创建", "冲突，拒绝复用意图号"]
    for case, status in zip(CASES, expected):
        events = run(case)
        assert events[-2][2]["response"][0] == status
        assert events[-1][2]["orders"] == [[1, "Michi", "W7", 1]]
    db = sqlite3.connect(":memory:")
    try:
        prepare(db)
        assert place(db, "Michi", "W7", 1) == ("创建", 1)
        assert place(db, "Koko", "W7", 2) == ("创建", 2)
        assert len(inspect(db)) == 2
    finally:
        db.close()


if __name__ == "__main__":
    verify()
    for name in CASES:
        print(name)
        pprint(run(name), sort_dicts=False)
