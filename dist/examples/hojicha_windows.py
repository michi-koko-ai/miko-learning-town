# /// script
# requires-python = ">=3.12"
# dependencies = ["openai==3.61.0", "google-genai==2.34.0", "anthropic==2.16.0", "httpx==0.29.0", "httpx2==2.17.0"]
# ///
"""Replay the Hojicha Tea Exchange. uv run --script hojicha_windows.py

Each SDK sends requests to an in-memory HTTP transport. The local tea tool
really runs. Model responses and hosted search observations are fixtures.
"""
import json
from importlib.metadata import version

import anthropic
import httpx
import httpx2
from google import genai
from google.genai import types
from openai import OpenAI

MENU = {"Hana": "plum tea", "Ren": "barley tea", "Aki": "roasted green tea"}
BOARD = "East gate opens at 18:00."
BOARD_URL = "https://festival.example/gates"
LOCAL_SCHEMA = {"type": "object", "properties": {"guest": {"type": "string"}},
                "required": ["guest"], "additionalProperties": False}
SEARCH = {"type": "web_search_20250305", "name": "web_search", "max_uses": 3}
CUSTOM = {"name": "read_order", "description": "Read one guest's labeled tea tin.",
          "input_schema": LOCAL_SCHEMA}


def compact(trace, owner, event, **fields):
    trace.append(dict(owner=owner, event=event, **fields))


def tea_tool(trace):
    def read_order(guest: str) -> str:
        """Read the tea assigned to this guest in the local order book."""
        result = MENU[guest]
        compact(trace, "app", "local_read", guest=guest, value=result)
        return result
    return read_order


def oai_turn(show, guest, hosted):
    trace = []
    read = tea_tool(trace)
    call_id = "call_" + show
    returned = []
    text = BOARD if hosted else MENU[guest]
    prompt = "When does the festival gate open?" if hosted else f"What tea is on {guest}'s order?"
    final = {"type": "message", "id": "msg_tea", "role": "assistant", "status": "completed",
             "content": [{"type": "output_text", "text": text,
                          "annotations": ([{"type": "url_citation", "url": BOARD_URL, "title": "Gate notice",
                                            "start_index": 0, "end_index": len(text)}] if hosted else [])}]}

    def send(request):
        body = json.loads(request.content)
        if hosted:
            assert body["tools"][0]["type"] == "web_search"
            output = [{"type": "web_search_call", "id": "ws_gate", "status": "completed",
                       "action": {"type": "search", "query": "festival gate hours"}}, final]
            compact(trace, "provider", "hosted_done", id="ws_gate", value=BOARD, source=BOARD_URL)
        elif not returned:
            assert body["tools"][0]["name"] == "read_order"
            output = [{"type": "function_call", "id": "fc_tea", "name": "read_order",
                       "call_id": call_id, "arguments": json.dumps({"guest": guest}), "status": "completed"}]
            compact(trace, "model", "client_call", id=call_id, name="read_order", guest=guest)
        else:
            item, = body["input"]
            assert body["previous_response_id"] == "resp_1"
            assert item == {"type": "function_call_output", "call_id": call_id, "output": MENU[guest]}
            compact(trace, "app", "send_result", id=item["call_id"], value=item["output"])
            output = [final]
        returned.append(output)
        return httpx.Response(200, json={"object": "response", "id": f"resp_{len(returned)}",
                              "model": "offline-tea", "created_at": 1, "status": "completed", "output": output})

    with httpx.Client(transport=httpx.MockTransport(send)) as http:
        client = OpenAI(api_key="offline-fixture", http_client=http, max_retries=0)
        tools = [{"type": "web_search"}] if hosted else [
            {"type": "function", "name": "read_order", "parameters": LOCAL_SCHEMA}]
        response = client.responses.create(model="offline-tea", input=prompt, tools=tools)
        if not hosted:
            call, = response.output
            result = read(**json.loads(call.arguments))
            response = client.responses.create(model="offline-tea", previous_response_id=response.id,
                      input=[{"type": "function_call_output", "call_id": call.call_id, "output": result}], tools=tools)
        assert response.output_text == text
        compact(trace, "app", "answer", value=response.output_text)
    return trace


def google_turn(guest):
    trace = []
    read = tea_tool(trace)
    calls = []

    def send(request):
        body = json.loads(request.content)
        if not calls:
            assert body["tools"][0]["functionDeclarations"][0]["name"] == "read_order"
            part = {"functionCall": {"name": "read_order", "args": {"guest": guest}}}
            compact(trace, "model", "sdk_call", name="read_order", guest=guest)
        else:
            [part] = body["contents"][-1]["parts"]
            result = part["functionResponse"]
            assert result["name"] == "read_order" and result["response"]["result"] == MENU[guest]
            compact(trace, "sdk", "auto_result", name="read_order", value=result["response"]["result"])
            part = {"text": MENU[guest]}
        calls.append(body)
        return httpx.Response(200, json={"candidates": [{"content": {"role": "model", "parts": [part]},
                                                        "finishReason": "STOP"}]})

    with httpx.Client(transport=httpx.MockTransport(send)) as http:
        with genai.Client(api_key="offline-fixture", http_options=types.HttpOptions(httpx_client=http)) as client:
            chat = client.chats.create(model="offline-tea", config=types.GenerateContentConfig(tools=[read]))
            result = chat.send_message(f"Read {guest}'s tea order.")
        assert result.text == MENU[guest] and len(calls) == 2
        compact(trace, "app", "answer", value=result.text)
    return trace


def claude_turn(show, guest, mixed, pauses):
    trace, sent, outputs = [], [], []
    client_id = "toolu_" + show
    read = tea_tool(trace)
    tools = [SEARCH, CUSTOM] if mixed else [SEARCH]
    text = MENU[guest] + ". " + BOARD if mixed else BOARD

    def server_call(i):
        return {"type": "server_tool_use", "id": "srvtoolu_gate" + str(i),
                "name": "web_search", "input": {"query": "festival gate hours"}}

    def search_result(i):
        return {"type": "web_search_tool_result", "tool_use_id": "srvtoolu_gate" + str(i),
                "content": [{"type": "web_search_result", "url": BOARD_URL,
                             "title": "Festival gate", "encrypted_content": "offline-fixture"}]}

    def send(request):
        body = json.loads(request.content)
        i = len(sent)
        assert body["tools"] == tools
        if i:
            prior = [m["content"] for m in body["messages"] if m["role"] == "assistant"]
            # The SDK may include optional fields with null defaults. The loop
            # must preserve every field the fixture actually supplied.
            assert len(prior) == len(outputs)
            for before, after in zip(outputs, prior, strict=True):
                for a, b in zip(before, after, strict=True):
                    assert all(b[k] == v for k, v in a.items())
            if mixed:
                [item] = body["messages"][-1]["content"]
                assert item == {"type": "tool_result", "tool_use_id": client_id, "content": MENU[guest]}
                compact(trace, "app", "send_result", id=client_id, value=MENU[guest])
            else:
                assert body["messages"][-1]["role"] == "assistant"
                compact(trace, "app", "resume_sent", kept=len(prior), tools=[t["name"] for t in body["tools"]])
        if not i and mixed:
            blocks = [server_call(0), {"type": "tool_use", "id": client_id,
                                      "name": "read_order", "input": {"guest": guest}}]
            stop = "tool_use"
            compact(trace, "provider", "pending_host", id=blocks[0]["id"])
            compact(trace, "model", "client_call", id=client_id, name="read_order", guest=guest)
        elif not mixed and i < pauses:
            blocks = ([search_result(i-1)] if i else []) + [server_call(i)]
            stop = "pause_turn"
            compact(trace, "provider", "pause_turn", id=blocks[-1]["id"], turns=i+1)
        else:
            result = search_result(max(0, i-1))
            blocks = [result, {"type": "text", "text": text}]
            stop = "end_turn"
            compact(trace, "provider", "hosted_done", id=result["tool_use_id"], value=BOARD, source=BOARD_URL)
        sent.append(body)
        outputs.append(blocks)
        return httpx2.Response(200, json={"type": "message", "id": f"msg_{i}", "role": "assistant",
                              "model": "offline-tea", "stop_reason": stop, "content": blocks,
                              "usage": {"input_tokens": 2, "output_tokens": 2}})

    with httpx2.Client(transport=httpx2.MockTransport(send)) as http:
        client = anthropic.Anthropic(api_key="offline-fixture", http_client=http, max_retries=0)
        messages = [{"role": "user", "content": f"Check the gate for {guest}."}]
        for _ in range(4):
            reply = client.messages.create(model="offline-tea", max_tokens=128, messages=messages, tools=tools)
            if reply.stop_reason == "end_turn":
                answer = next(b.text for b in reply.content if b.type == "text")
                assert answer == text
                compact(trace, "app", "answer", value=answer)
                break
            messages.append({"role": "assistant", "content": reply.content})
            if reply.stop_reason == "tool_use":
                call, = [b for b in reply.content if b.type == "tool_use"]
                value = read(**call.input)
                messages.append({"role": "user", "content": [
                    {"type": "tool_result", "tool_use_id": call.id, "content": value}]})
            else:
                assert reply.stop_reason == "pause_turn"
        else:
            raise AssertionError("Continuation budget exhausted")
    return trace


def record():
    cast = [
        ("tin", "A guest’s tin", "openai", "Hana"), ("gate", "The festival notice", "hosted", "Ren"),
        ("apron", "The self-tying apron", "google", "Aki"), ("steam", "A pause in the steam", "pause", "Hana"),
        ("duet", "Two windows ring", "mixed", "Ren"), ("mist", "Two banks of mist", "double", "Aki"),
        ("late", "The late pickup", "openai", "Ren"), ("night", "The lantern shift", "mixed", "Hana"),
        ("banner", "The paper banner", "hosted", "Aki"), ("tray", "The bamboo tray", "google", "Hana"),
        ("haze", "Haze at the gate", "pause", "Ren"), ("fog", "Mist on the steps", "double", "Hana"),
        ("leaves", "Tea leaves for three", "openai", "Aki"), ("last", "The closing bell", "mixed", "Aki"),
    ]
    orders = []
    for code, title, kind, guest in cast:
        if kind in ("openai", "hosted"):
            trace = oai_turn(code, guest, kind == "hosted")
        elif kind == "google":
            trace = google_turn(guest)
        else:
            trace = claude_turn(code, guest, kind == "mixed", 2 if kind == "double" else 1)
        orders.append(dict(id=code, title=title, kind=kind, guest=guest, trace=trace))
    return {"packages": {k: version(k) for k in ("openai", "google-genai", "anthropic", "httpx", "httpx2")},
            "orders": orders}


if __name__ == "__main__":
    print(json.dumps(record(), ensure_ascii=False, indent=2))
