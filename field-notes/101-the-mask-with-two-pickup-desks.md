# The mask with two pickup desks

Two guests hand Michi the same slip. “Reserve a fox mask for me, please.” Both desks have stock. One guest plans to cross the bridge to River. The other wants Hill. The stock tool can read both racks. Which tool argument could it fill from the slip alone? [Open Inari Mask Atelier](https://michi-koko-ai.github.io/miko-learning-town/inari.html#counter).

## Build the first call

An agent can use a model to propose its next action, a harness to run a tool and a runtime to carry the job across messages. At the atelier, you play the proposal and decide which pickup argument the harness sends. Try ticket E. The guest already asked for River. Pass River to the reservation tool, then open the receipt book. You will see one reservation and zero guest questions. [Build your first bakery agent](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=workbench).

Now try tickets A and B. Keep the pickup field blank and send the envelope to the tool. It sends a form through the client. The guest’s reply supplies the missing pickup preference. Watch A collect at River and B at Hill. Guessing River can produce a plausible receipt on A and the wrong reservation on B. Zhang and Choi study deciding when to clarify, choosing a question and using its answer. Suri and colleagues study uncertainty about structured tool parameters. The paired slips are an authored example of that design problem. [Clarify When Necessary](https://arxiv.org/abs/2311.09469) · [Structured Uncertainty guided Clarification for LLM Agents](https://aclanthology.org/2026.findings-acl.2028/).

## Check feasibility and preference separately

Tickets F and I both have only the Hill desk open. F explicitly allows any open desk, so the tool reserves Hill without a question. I leaves pickup unspecified. The guest replies River, which is unavailable. Nothing is booked. Offering Hill would be a new proposal for the guest to consider. On a sold-out ticket the empty racks can settle the order before anyone asks about pickup.

A submitted form, an explicit decline and a dismissed form also lead to different replies. A decline or dismissal leaves the reservation book empty here. Microsoft’s host guide shows how an MCP client can present a structured form during a tool interaction. [Microsoft’s concrete form example](https://learn.microsoft.com/en-us/copilot/cowork/cowork-elicitation-forms) · [Google Research on eliciting preferences](https://research.google/pubs/asking-clarifying-questions-for-preference-elicitation-with-large-language-models/).

## Follow the same question through two protocol revisions

1. November 2025 route. The reservation tool starts and sends a nested form request. The interface collects the guest’s answer and returns it to the waiting tool. One invocation can receive the answer and finish.
2. July 2026 route. The tool returns an input-required result. The interface presents the form and attaches the keyed answer to a retried request. In this implementation the tool body starts again and validates the supplied pickup.
3. Result. With the brass punch at successful reservation, a guest who accepts Hill receives one reservation and one voucher in either route. A guest who declines receives neither.

Open “See the Python behind this step” while carrying the form to read the corresponding lines of the runnable server and client. The downloadable counter uses two server implementations. The actual Python SDK client negotiated the two dated protocol revisions with the corresponding servers. The browser displays a deterministic simulation that can be checked against that program. [2025 protocol](https://modelcontextprotocol.io/specification/2025-11-25/client/elicitation) · [2026 protocol](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation) · [Runnable MCP counter](https://michi-koko-ai.github.io/miko-learning-town/examples/inari_mask_counter.py).

## Catch the two-tailed fox

Put the punch at tool entry. On the returned-form route one guest answer takes two tool entries. The keeper prints two vouchers for one reservation. A decline can produce two vouchers and zero reservations. Move the punch to the arrival of any answer and an explicit pickup order can receive a reservation without a voucher. Finally put the punch beside the successful reservation. Predict three counts before opening all twenty till records. This exercise checks where an effect belongs within a form exchange. Independent network retries in a production reservation service also need a durable operation identity and a policy for duplicate submissions. [Play the night shift](https://michi-koko-ai.github.io/miko-learning-town/inari.html#night) · [Study reliable tool effects](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-10).

## Take the counter apart

Start with the core concepts segment at 05:04 in Microsoft’s MCP course recording. At 15:07, follow the first server lesson and draw the client, tool and world state. Then run the town’s Python example in an environment with Python 3.12 and `mcp==2.3.0`. Each of the sixty trials starts with a fresh in-memory server. Compare tool entries, questions, final receipts and vouchers on the same ten guest cards across two protocols and three punch placements. [Microsoft course recording](https://www.youtube.com/watch?v=VfZlglOWWZw) · [Open course and labs](https://github.com/microsoft/mcp-for-beginners).
