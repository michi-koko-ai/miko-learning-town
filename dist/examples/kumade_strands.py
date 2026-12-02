"""An offline Strands graph and a SQLite rake counter. Python 3.12; strands-agents==1.68.0."""

from contextlib import contextmanager
import json
import sqlite3
import tempfile
from pathlib import Path
from strands import Agent, tool
from strands.models import Model
from strands.multiagent import GraphBuilder


class BoothModel(Model):
    def __init__(self, action=None):
        self.action = action

    def get_config(self):
        return {"model_id": "paper-fair"}

    def update_config(self, **kwargs):
        pass

    def structured_output(self, *args, **kwargs):
        raise NotImplementedError()

    async def stream(self, messages, tool_specs=None, system_prompt=None, **kwargs):
        result = next(
            (b["toolResult"] for b in messages[-1]["content"] if "toolResult" in b),
            None,
        )
        use = self.action if not result else None
        yield {"messageStart": {"role": "assistant"}}
        if use:
            yield {
                "contentBlockStart": {
                    "start": {
                        "toolUse": {
                            "toolUseId": "booth-call-" + str(len(messages)),
                            "name": use,
                        }
                    }
                }
            }
            yield {"contentBlockDelta": {"delta": {"toolUse": {"input": "{}"}}}}
        else:
            yield {"contentBlockStart": {"start": {}}}
            yield {
                "contentBlockDelta": {
                    "delta": {
                        "text": result["content"][0]["text"]
                        if result
                        else "Stage ready."
                    }
                }
            }
        yield {"contentBlockStop": {}}
        yield {"messageStop": {"stopReason": "tool_use" if use else "end_turn"}}


def fair(wanted, policy, database):
    @contextmanager
    def connect():
        db = sqlite3.connect(database)
        try:
            with db:
                yield db
        finally:
            db.close()

    with connect() as db:
        db.executescript(
            "create table charms(charm text primary key);create table wraps(id integer primary key, contents text);"
        )

    def deposit(charm):
        with connect() as db:
            db.execute("insert or ignore into charms values(?)", (charm,))
        return charm + " delivered"

    @tool
    def collect_fan() -> str:
        """Deliver one painted fan charm for this guest."""
        return deposit("fan")

    @tool
    def collect_crane() -> str:
        """Deliver one folded crane charm for this guest."""
        return deposit("crane")

    @tool
    def wrap_rake() -> str:
        """Tie the available charms to a rake and record this wrapping."""
        with connect() as db:
            items = [
                v for (v,) in db.execute("select charm from charms order by charm")
            ]
            db.execute("insert into wraps(contents) values(?)", (json.dumps(items),))
        return json.dumps(items)

    agents = {}
    for name, fn in [
        ("desk", None),
        ("fan", collect_fan),
        ("paint", None),
        ("dry", None),
        ("crane", collect_crane),
        ("wrap", wrap_rake),
        ("help", None),
    ]:
        agents[name] = Agent(
            name=name,
            model=BoothModel(fn.tool_name if fn else None),
            tools=[fn] if fn else [],
            callback_handler=None,
        )
    g = GraphBuilder()
    for name, agent in agents.items():
        g.add_node(agent, name)
    g.set_entry_point("desk")
    g.set_max_node_executions(14)
    g.add_edge("desk", "fan", lambda state: "fan" in wanted)
    g.add_edge("desk", "paint", lambda state: "crane" in wanted)
    g.add_edge("desk", "help", lambda state: not wanted)
    g.add_edge("paint", "dry")
    g.add_edge("dry", "crane")

    def ready(state):
        completed = {node.node_id for node in state.completed_nodes}
        return policy == "any" or (
            set(wanted) if policy == "selected" else {"crane", "fan"}
        ).issubset(completed)

    for source in ["fan", "crane"]:
        g.add_edge(source, "wrap", ready)
    result = g.build()("Make a lucky rake for this order.")
    with connect() as db:
        wrapped = [
            json.loads(v)
            for (v,) in db.execute("select contents from wraps order by id")
        ]
    counts = {k: sum(n.node_id == k for n in result.execution_order) for k in agents}
    return dict(
        selected=sorted(wanted),
        policy=policy,
        status=result.status.value,
        nodes=counts,
        wraps=wrapped,
    )


def trials():
    with tempfile.TemporaryDirectory() as d:
        for i, wanted in enumerate([[], ["fan"], ["crane"], ["fan", "crane"]]):
            for policy in ["any", "all", "selected"]:
                row = fair(wanted, policy, Path(d) / (str(i) + policy + ".db"))
                correct = [sorted(wanted)] if wanted else []
                if policy == "selected":
                    assert row["wraps"] == correct
                if policy == "all" and len(wanted) == 1:
                    assert row["wraps"] == []
                if policy == "any" and len(wanted) == 2:
                    assert row["wraps"] == [["fan"], ["crane", "fan"]]
                if not wanted:
                    assert row["nodes"]["help"] == 1
                print(json.dumps(row))


if __name__ == "__main__":
    trials()
