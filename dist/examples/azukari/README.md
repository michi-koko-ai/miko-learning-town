# Azukari Ribbon Hall workshop

Koko’s flavor belongs to the guest, her parcel belongs to one order, and six bells is this bakery’s closing hour. Change which clerk opens the order and compare what was filed, retrieved and ultimately handed to the model.

## Reproduce the Google ADK receipts

Use an isolated Python environment with `google-adk==2.15.1`, `sqlalchemy==2.1.9`, and `aiosqlite==0.22.1`. No API keys are needed. The temporary SQLite database used by the recorder is discarded when the run ends.

```sh
python record-rooms.py rooms.json
python record-prompts.py prompts.json
python record-search.py search.json
```

The session experiment checks four scopes, four guest views, partial and completed events, and fresh reads across two backends. The runner experiment uses a local recording BaseLlm to capture three actual model requests. The search experiment indexes local event texts, repeats the insertion, and changes the guest and shop.

## Reproduce the LangGraph receipts

Use an isolated Python environment with `langgraph==1.2.24` and `langgraph-checkpoint==4.3.2`.

```sh
python record-graph.py graph.json
```

Six graph invocations use a real in-memory checkpointer and store. A deterministic clerk explicitly reads a profile using a (shop, guest) namespace. Compare the parcel in the thread checkpoint with the note that the clerk actually received.

The workshop uses synthetic guests. The examples exercise the installed SDKs locally. [ADK state](https://adk.dev/sessions/state/) · [ADK memory](https://adk.dev/sessions/memory/) · [LangGraph persistence](https://docs.langchain.com/oss/python/langgraph/persistence) · [DeepLearning.AI memory course](https://www.deeplearning.ai/courses/long-term-agentic-memory-with-langgraph) · [CoALA](https://arxiv.org/abs/2309.02427).
