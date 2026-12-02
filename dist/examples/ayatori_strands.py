"""Install strands-agents==1.68.0 and run with Python 3.12.

All actors use a local scripted model. The installed SDK runs the tools, graph
and swarm. Each output line records one independent ticket performance.
"""

import json
from strands import Agent, tool
from strands.models import Model
from strands.multiagent import Swarm, GraphBuilder


class PaperModel(Model):
    def __init__(self, role, mode, trail):
        self.role, self.mode, self.trail = role, mode, trail
        self.count = 0

    def update_config(self, **kwargs):
        pass

    def get_config(self):
        return {"model_id": "local-paper"}

    def structured_output(self, *args, **kwargs):
        raise NotImplementedError()

    async def stream(self, messages, tool_specs=None, system_prompt=None, **kwargs):
        self.count += 1
        last = messages[-1]["content"]
        result = next((b["toolResult"] for b in last if "toolResult" in b), None)
        prompt = " ".join(b.get("text", "") for b in last)
        kind = None
        args = None
        reply = "Finished my turn."
        if result:
            called = next(
                b["toolUse"]["name"] for b in messages[-2]["content"] if "toolUse" in b
            )
            if called == "find_lantern" and self.mode == "graph":
                reply = "Pickup slip " + result["content"][0]["text"]
            elif called == "find_lantern" and self.mode == "call":
                kind = "ask_keeper"
                args = {"slip": result["content"][0]["text"]}
            elif called == "ask_keeper":
                reply = "Michi reports: " + result["content"][0]["text"]
            elif called == "find_lantern":
                slip = result["content"][0]["text"]
                kind = "handoff_to_agent"
                args = dict(
                    agent_name="Bellkeeper",
                    message="Check the pickup slip.",
                    context={"slip": slip} if self.mode == "carry" else {},
                )
            if called == "ring_bell":
                reply = result["content"][0]["text"]
        elif self.mode == "bounce":
            kind = "handoff_to_agent"
            args = dict(
                agent_name="Bellkeeper" if self.role == "Michi" else "Michi",
                message="Can you handle it?",
            )
        elif self.role == "Michi":
            kind = "find_lantern"
            args = {"ticket": "A17"}
        elif "PLUM-A17" in prompt:
            kind = "ring_bell"
            args = {"slip": "PLUM-A17"}
        else:
            reply = "Please bring the original pickup slip."
        self.trail.append([self.role, kind or reply])
        yield {"messageStart": {"role": "assistant"}}
        if kind:
            yield {
                "contentBlockStart": {
                    "start": {
                        "toolUse": {
                            "name": kind,
                            "toolUseId": self.role + str(self.count),
                        }
                    }
                }
            }
            yield {
                "contentBlockDelta": {"delta": {"toolUse": {"input": json.dumps(args)}}}
            }
        else:
            yield {"contentBlockStart": {"start": {}}}
            yield {"contentBlockDelta": {"delta": {"text": reply}}}
        yield {"contentBlockStop": {}}
        yield {"messageStop": {"stopReason": "tool_use" if kind else "end_turn"}}


def run(mode):
    trail = []
    receipts = []

    @tool
    def find_lantern(ticket: str) -> str:
        """Read the lantern slip for this ticket."""
        return "PLUM-A17" if ticket == "A17" else "Unknown ticket"

    @tool
    def ring_bell(slip: str) -> str:
        """Ring for a verified lantern pickup."""
        if slip != "PLUM-A17":
            return "Missing slip"
        if slip not in receipts:
            receipts.append(slip)
        return "Pickup ready for " + slip

    keeper = Agent(
        name="Bellkeeper",
        model=PaperModel("Bellkeeper", mode, trail),
        tools=[ring_bell],
        callback_handler=None,
    )

    @tool
    def ask_keeper(slip: str) -> str:
        """Ask the bellkeeper to verify a slip and return the outcome."""
        return str(keeper(slip))

    tools = [find_lantern, ask_keeper] if mode == "call" else [find_lantern]
    director = Agent(
        name="Michi",
        model=PaperModel("Michi", mode, trail),
        tools=tools,
        callback_handler=None,
    )
    task = "Find the pickup bell for ticket A17."
    if mode == "call":
        reply = director(task)
        assert "Michi reports: Pickup ready for PLUM-A17" in str(reply)
        history = []
        status = reply.stop_reason
    else:
        if mode == "graph":
            builder = GraphBuilder()
            for actor in [director, keeper]:
                builder.add_node(actor, actor.name)
            builder.set_max_node_executions(3)
            builder.set_entry_point("Michi")
            builder.add_edge("Michi", "Bellkeeper")
            team = builder.build()
        else:
            team = Swarm(
                [director, keeper],
                entry_point=director,
                max_iterations=3,
                max_handoffs=6,
            )
        result = team(task)
        history = [
            n.node_id
            for n in (
                result.execution_order if mode == "graph" else result.node_history
            )
        ]
        status = result.status.value
    return dict(
        mode=mode, history=history, status=status, trail=trail, receipts=receipts
    )


if __name__ == "__main__":
    for mode in ["call", "graph", "empty", "carry", "bounce"]:
        row = run(mode)
        print(json.dumps(row), flush=True)
        assert row["receipts"] == (
            ["PLUM-A17"] if mode in ("carry", "graph", "call") else []
        )
        assert len(row["history"]) == ({"bounce": 3, "call": 0}.get(mode, 2))
