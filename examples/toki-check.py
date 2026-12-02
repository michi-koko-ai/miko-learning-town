"""Run Toki’s offline trace workshop under Python 3.12.

Install openai-agents==0.26.1 and opentelemetry-sdk==1.45.2.
Without arguments, print captured SDK fixtures. With a saved game, replay it.
"""

import asyncio
import json
import sys
from importlib.metadata import version

from agents import Agent, Model, ModelResponse, Runner, Usage, function_tool
from agents.tracing import TracingProcessor, set_trace_processors
from openai.types.responses import (
    ResponseFunctionToolCall,
    ResponseOutputMessage,
    ResponseOutputText,
)
from opentelemetry.context import Context
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import SimpleSpanProcessor
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter
from opentelemetry.trace import Link, SpanKind, format_span_id, set_span_in_context
from opentelemetry.trace.propagation.tracecontext import TraceContextTextMapPropagator


class LocalTrace(TracingProcessor):
    def __init__(self):
        self.spans = []

    def on_trace_start(self, trace):
        pass

    def on_trace_end(self, trace):
        pass

    def on_span_start(self, span):
        pass

    def on_span_end(self, span):
        self.spans.append(span.export())

    def force_flush(self):
        pass

    def shutdown(self):
        pass


class PaperClerk(Model):
    def __init__(self, clerk):
        self.clerk = clerk

    async def get_response(self, system_instructions, input, *args, **kwargs):
        slips = {
            r["call_id"]: r["output"]
            for r in input
            if isinstance(r, dict) and r.get("type") == "function_call_output"
        }
        if self.clerk == "Michi":
            name, call = (
                ("transfer_to_koko", "Q17") if "P17" in slips else ("read_purse", "P17")
            )
        elif "S17" not in slips:
            name, call = "read_tray", "S17"
        else:
            purse, tray = json.loads(slips["P17"]), json.loads(slips["S17"])
            answer = (
                "Offer plum"
                if tray["stock"] and tray["price"] <= purse["coins"]
                else "Hold order"
            )
            output = ResponseOutputMessage(
                id="paper-reply",
                role="assistant",
                type="message",
                status="completed",
                content=[
                    ResponseOutputText(type="output_text", text=answer, annotations=[])
                ],
            )
            return ModelResponse(output=[output], usage=Usage(), response_id=None)
        output = ResponseFunctionToolCall(
            type="function_call", call_id=call, name=name, arguments="{}"
        )
        return ModelResponse(output=[output], usage=Usage(), response_id=None)

    async def stream_response(self, *args, **kwargs):
        raise NotImplementedError("The paper clerk uses complete turns.")
        yield


async def agents_run(stock):
    recorder = LocalTrace()
    set_trace_processors([recorder])

    @function_tool
    def read_purse() -> str:
        """Read the guest’s two-coin budget."""
        return json.dumps({"coins": 2})

    @function_tool
    def read_tray() -> str:
        """Read current stock and price for a plum bun."""
        return json.dumps({"stock": stock, "price": 2})

    koko = Agent(name="Koko", model=PaperClerk("Koko"), tools=[read_tray])
    michi = Agent(
        name="Michi", model=PaperClerk("Michi"), tools=[read_purse], handoffs=[koko]
    )
    result = await Runner.run(michi, "Can I afford the plum bun?", max_turns=5)
    spans = []
    for row in recorder.spans:
        data = row["span_data"]
        spans.append(
            dict(
                id=row["id"],
                parent=row["parent_id"],
                kind=data["type"],
                name=data.get("name") or data.get("to_agent") or data["type"],
                target=data.get("to_agent"),
                trace=row["trace_id"],
                **(
                    {"result": json.loads(data["output"])}
                    if data["type"] == "function"
                    else {}
                ),
            )
        )
    by_id = {s["id"]: s for s in spans}
    owners = {}
    handoffs = []
    for span in spans:
        parent = by_id.get(span["parent"])
        while parent and parent["kind"] != "agent":
            parent = by_id.get(parent["parent"])
        if span["kind"] == "function":
            owners[span["name"]] = parent["name"] if parent else None
        if span["kind"] == "handoff":
            handoffs.append((parent["name"] if parent else None, span["target"]))
    if owners != {"read_purse": "Michi", "read_tray": "Koko"} or handoffs != [
        ("Michi", "Koko")
    ]:
        raise ValueError(
            "The runner did not record both tool owners and their handoff."
        )
    return dict(final=result.final_output, spans=spans)


def otel_run(carrier_on, inputs):
    provider = TracerProvider()
    exporter = InMemorySpanExporter()
    provider.add_span_processor(SimpleSpanProcessor(exporter))
    tracer = provider.get_tracer("miko.toki")
    propagator = TraceContextTextMapPropagator()

    def record(name, minute, **options):
        begin = minute * 60 * 10**9
        span = tracer.start_span(name, start_time=begin, **options)
        span.end(end_time=begin + 10**8)
        return span

    sender = record("question", 602, kind=SpanKind.PRODUCER, context=Context())
    carrier = {}
    if carrier_on:
        propagator.inject(carrier, context=set_span_in_context(sender))
    stock = record(
        "stock",
        597,
        kind=SpanKind.CONSUMER,
        context=propagator.extract(carrier, context=Context()),
    )
    purse = record("purse", 601, context=Context())
    weather = record("weather", 600, context=Context())
    sources = {"stock": stock, "purse": purse, "weather": weather}
    record(
        "answer",
        606,
        context=Context(),
        links=[Link(sources[i].get_span_context()) for i in inputs],
    )
    rows = exporter.get_finished_spans()
    by_id = {s.context.span_id: s.name for s in rows}
    answer = next(s for s in rows if s.name == "answer")
    consumer = next(s for s in rows if s.name == "stock")
    result = dict(
        parent=by_id.get(consumer.parent.span_id) if consumer.parent else None,
        links=[by_id[link.context.span_id] for link in answer.links],
        carrier=carrier.get("traceparent"),
        spans=[
            dict(
                name=s.name,
                id=format_span_id(s.context.span_id),
                trace=f"{s.context.trace_id:032x}",
                parent=format_span_id(s.parent.span_id) if s.parent else None,
                links=[format_span_id(link.context.span_id) for link in s.links],
            )
            for s in rows
        ],
    )
    provider.shutdown()
    return result


def fixtures():
    wires = {}
    for i in range(16):
        inputs = [
            name
            for bit, name in enumerate(("stock", "purse", "weather"), 1)
            if i & (1 << bit)
        ]
        wires[str(i)] = otel_run(bool(i & 1), inputs)
    return dict(
        versions={p: version(p) for p in ("openai-agents", "opentelemetry-sdk")},
        wires=wires,
        stocked=asyncio.run(agents_run(1)),
        empty=asyncio.run(agents_run(0)),
    )


WORKERS = ["M1 M2 M3 M4".split(), "K1 K2 K3".split()]
MAIL = {"Q17": ("M2", "K2"), "S17": ("K3", "M3")}
QUESTIONS = [
    ("M2", "K2", "none"),
    ("K1", "M2", "none"),
    ("M4", "K2", "none"),
    ("M2", "K2", "Q17"),
]


def precedes(a, b, missing):
    edges = [pair for row in WORKERS for pair in zip(row, row[1:])]
    edges.extend(pair for key, pair in MAIL.items() if key != missing)
    known = {a}
    for _ in range(7):
        known.update(y for x, y in edges if x in known)
    return a != b and b in known


def verdict(left, right, mask):
    ids = WORKERS[0] + WORKERS[1]
    if (
        left == right
        or left not in ids
        or right not in ids
        or mask not in ("none", *MAIL)
    ):
        raise ValueError("Invalid pair or envelope")
    if precedes(left, right, mask):
        return "before"
    if precedes(right, left, mask):
        return "after"
    return "concurrent" if mask == "none" else "unknown"


def check(log, real):
    if log["format"] != "toki-loft/1":
        raise ValueError("Unknown receipt")
    order = log["order"]
    done = set()
    ids = WORKERS[0] + WORKERS[1]
    for tag in order:
        if (
            tag not in ids
            or tag in done
            or any(precedes(p, tag, "none") and p not in done for p in ids)
        ):
            raise ValueError("A stamp was duplicated or arrived before its cause")
        done.add(tag)
    answers = log["answers"]
    if len(answers) > len(QUESTIONS) or any(
        a != verdict(*q) for a, q in zip(answers, QUESTIONS)
    ):
        raise ValueError("A clock verdict disagrees with the message graph")
    wiring = log["wiring"]
    if type(wiring) is not int or wiring not in range(16):
        raise ValueError("Invalid signal wiring")
    observed = real["wires"][str(wiring)]
    if log["observed"] != {"parent": observed["parent"], "links": observed["links"]}:
        raise ValueError("The exported spans disagree with the recorded wires")
    evidence = log.get("evidence")
    if evidence is not None:
        expected = {"tool": "read_tray"}
        for run in ("stocked", "empty"):
            expected[run] = next(
                s["result"] for s in real[run]["spans"] if s["name"] == "read_tray"
            )
        if evidence != expected or expected["stocked"] == expected["empty"]:
            raise ValueError(
                "The claimed evidence does not match the two tool results."
            )
    trial = log.get("experiment")
    if trial is not None and (
        trial["offset"] not in (-6, 0, 6)
        or trial["verdict"] != verdict(trial["left"], trial["right"], trial["mask"])
    ):
        raise ValueError("Experiment disagrees with graph reachability")
    if (
        real["stocked"]["final"] != "Offer plum"
        or real["empty"]["final"] != "Hold order"
    ):
        raise ValueError("The agent runner lost the stock observation")
    return f"Verified {len(done)}/7 stamps, {len(answers)}/4 clock verdicts, carrier parent {observed['parent']}, join links {observed['links']}, and both agent outcomes."


if __name__ == "__main__":
    try:
        real = fixtures()
        if len(sys.argv) == 1:
            print(json.dumps(real, indent=2))
        else:
            with open(sys.argv[1], encoding="utf-8") as f:
                print(check(json.load(f), real))
    except (ValueError, KeyError, TypeError, OSError) as error:
        sys.exit(str(error))
