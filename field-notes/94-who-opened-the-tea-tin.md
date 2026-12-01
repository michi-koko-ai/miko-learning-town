# Who opened the tea tin?

Hana wants to know which tea the café set aside for her. The model can ask for a lookup. Only the café has the private order book. Across the lane, the festival also publishes a gate notice that a provider search can retrieve. Ring the two bells and follow the result of each request. [Play Hojicha Tea Exchange](https://michi-koko-ai.github.io/miko-learning-town/hojicha.html#windows).

## Begin with one function and one return tag

In the first order, the model requests read_order with Hana as the guest. The incoming Responses item has type function_call and its arguments have finished generating. The café still has work to do. Michi opens the book and finds plum tea. Koko sends a function_call_output carrying the value and the original call_id, call_tin. Sending the name read_order as the return tag loses the identity of this particular request.

The function and the model have different jobs. A model can learn when to request an API, which arguments to give it and how to use the result. Toolformer studied learning these choices. The Hugging Face course introduces the function contract. The Full Stack lecture puts tool use alongside other ways to augment a language model. Try labeling who owns the data, who proposes an action and who executes it in each example. [Hugging Face course lesson](https://huggingface.co/learn/agents-course/en/unit1/tools) · [Toolformer paper](https://arxiv.org/abs/2302.04761) · [Augmented Language Models lecture](https://fullstackdeeplearning.com/llm-bootcamp/spring-2023/augmented-language-models/) · [OpenAI function calling](https://developers.openai.com/api/docs/guides/function-calling).

## What does automatic mean here?

Koko registers a Python function with the Google Gen AI SDK and calls chat.send_message once. The first fixture response asks for Aki’s tea. The SDK calls the registered function inside the application. It sends the observation back in a functionResponse and receives the final text. One application-level chat call produced two HTTP requests and one local read. A second manual dispatcher would duplicate this read. The downloadable program records the callback itself and checks the outgoing request. [Google Gen AI Python SDK](https://googleapis.github.io/python-genai/) · [Google function-calling guide](https://ai.google.dev/gemini-api/docs/function-calling).

For the public gate notice the OpenAI recording has a completed web_search_call and a final message with a URL citation. The app can use the notice without executing a second search. Both examples automate work, but the Google callback runs in the café’s process and the hosted search belongs to the provider. The café replay supplies the hosted observation from a fixture. [Hosted web search](https://developers.openai.com/api/docs/guides/tools-web-search) · [OpenAI’s introduction to built-in tools](https://openai.com/index/new-tools-for-building-agents/).

## A request can cross both windows

On the duet order, the Anthropic response contains a server search block and a client tool request. The search has no matching result yet. The stop reason is tool_use. Run the client lookup and return a tool_result tied to the client’s ID. Preserve the assistant content that carried both requests. The provider can then finish its own search. The player can try adding an invented result for the pending search and see where the outgoing tray goes wrong. [Anthropic server tools, including mixed turns](https://platform.claude.com/docs/en/agents-and-tools/tool-use/server-tools).

A pause_turn takes a different path. Send the paused assistant response back with the same tool configuration. If the next response pauses again, keep both pages in order. The mist order checks the full history that actually reached the mock transport. These tea examples use web search. A server tool backed by a container may also require the container ID on continuation. [Anthropic continuation guide](https://platform.claude.com/docs/en/agents-and-tools/tool-use/server-tools).

## Leave a rulebook for the next shift

Eight night orders use fresh request IDs or guest assignments from the same protocol families as the rehearsals. Return exact client IDs, use the existing executor and supply only the client result on a mixed turn. Keeping only the most recent paused page serves seven guests. The repeated pause fails because the earlier page is missing. Keeping the complete history with the tool declaration serves all eight, with five actual local tea reads in the corresponding SDK traces.

The browser is a routing game over recorded events. In the downloadable lab, three real Python clients serialize requests and parse authored replies through in-memory HTTP transports. The program asserts the outgoing IDs, values and paused content. The short slip fields on the counter are explanatory excerpts. The model choices, gate notice and gate URL are fictional. Run the program to reproduce all fourteen traces. [SDK lab](https://michi-koko-ai.github.io/miko-learning-town/examples/hojicha_windows.py) · [Captured event sequences](https://michi-koko-ai.github.io/miko-learning-town/examples/hojicha-traces.json).
