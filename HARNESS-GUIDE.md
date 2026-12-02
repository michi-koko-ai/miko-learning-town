# The Miko harness field guide

Follow a request from the user to a model, a tool, its observation and the next decision. Every workbench has a small town example you can follow in an interactive diagram. The timing and shell costs in the game are teaching fixtures.

[Play Harbor Dispatch](https://michi-koko-ai.github.io/miko-learning-town/harbor.html) · [Compare real harnesses](https://michi-koko-ai.github.io/miko-learning-town/harbor.html#benches) · [Open the research room](https://michi-koko-ai.github.io/miko-learning-town/harbor.html#research)

In Ayatori Thread Theatre the same order reaches a bellkeeper by a specialist call, a graph edge or a swarm handoff. Compare five native Strands recordings and follow the actual pickup receipt. [Play the puppet theatre](https://michi-koko-ai.github.io/miko-learning-town/ayatori.html#play) · [Read the worked example](field-notes/184-the-string-that-stayed-with-michi.md).

## Build a three-cat swarm

Give Koko the north notice, Michi the east notice, and Tama the west notice. The lead must receive one verified slip per pier before issuing a bulletin.

```mermaid
flowchart LR
  G[Lead splits three tasks] --> N[North scout]
  G --> E[East scout]
  G --> W[West scout]
  N --> J[Join three source slips]
  E --> J
  W --> J
  J --> Q{All three verified?}
  Q -->|Yes| B[Issue one bulletin]
  Q -->|No| H[Withhold and report missing evidence]
```

[Run the Python example](examples/harbor_swarm.py) · [Read how it works](field-notes/03-three-cats-three-piers.md)

## Pi

A minimal, multi-model coding harness in the current earendil-works lineage, descended from mariozechner/badlogic pi-mono

Michi runs Pi with read-only tools to inspect the ferry app and explain where departure times enter the system.

```mermaid
flowchart LR
  S0["Open project"]
  S1["Read key files"]
  S0 --> S1
  S2["Trace data path"]
  S1 --> S2
  S3["Explain findings"]
  S2 --> S3
```

**How the request moves**

1. The CLI loads project and user resources, selects a provider and model, and creates an AgentSession shared by interactive, print, JSON, and RPC modes.
2. AgentSession assembles instructions, tools, messages, session persistence, extensions, and compaction around the lower-level agent core.
3. The core loop converts its messages at the model boundary, streams an assistant response, validates and executes requested tools, appends tool results, and calls the model again while tool work or queued steering remains.
4. The loop emits lifecycle and message events. Session management records a JSONL tree so a user can resume, branch, export, or compact a conversation.
5. Benign documented example: pi --tools read,grep,find,ls --print "Summarize this repository without changing files"

**Build** · Extend the harness with TypeScript extensions, skills, prompt templates, themes, packages, custom tools, or embed it through its TypeScript SDK or JSONL RPC mode.

**Use** · Use Pi when you want a small terminal harness, provider choice, inspectable session files, and strong customization. Install the current package with npm install -g --ignore-scripts @earendil-works/pi-coding-agent, authenticate, then run pi in a project.

**Trade-off** · Its minimalism is deliberate. The current README says subagents, plan mode, built-in todos, and permission popups are omitted by default. Its security guide also warns that the working directory controls discovery but does not sandbox process access. Use a container or add an approval boundary for untrusted work. Historical @mariozechner/pi-* names and badlogic/pi-mono links may appear in older material, while badlogic/pi-mono now redirects to earendil-works/pi and current source imports use @earendil-works packages.

[Play with this diagram](https://michi-koko-ai.github.io/miko-learning-town/harbor.html#benches/0) · [Pi repository and current lineage](https://github.com/earendil-works/pi) · [Pi agent loop source](https://github.com/earendil-works/pi/blob/main/packages/agent/src/agent-loop.ts) · [Pi AgentSession source](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/src/core/agent-session.ts) · [Pi command-line reference](https://raw.githubusercontent.com/earendil-works/pi/main/packages/coding-agent/docs/cli.md) · [Pi security model](https://raw.githubusercontent.com/earendil-works/pi/main/packages/coding-agent/docs/security.md)

## Claude Code

Anthropic's standalone agentic coding tool for terminal, IDE, desktop, and web

Koko asks Claude Code to fix a broken bell test, watches it inspect the failure, edit one file, and rerun the test.

```mermaid
flowchart LR
  S0["Run bell test"]
  S1["Read failure"]
  S0 --> S1
  S2["Edit bell logic"]
  S1 --> S2
  S3["Rerun test"]
  S2 --> S3
```

**How the request moves**

1. A prompt enters a harness that gathers repository context with search and file tools.
2. Claude chooses actions such as reading files, editing code, running commands, searching the web, or invoking connected MCP tools.
3. Each tool result returns to the model as a new observation, and the loop adapts its next step.
4. Verification tools such as tests, builds, and code intelligence feed results back into the same gather, act, verify cycle until the task is complete or the user interrupts.
5. Benign documented example: claude -p "explain this function"

**Build** · Customize project behavior with CLAUDE.md, skills, hooks, subagents, plugins, MCP servers, permissions, and session controls. The standalone product supplies the harness and interfaces rather than requiring an application to implement the loop.

**Use** · Use Claude Code for interactive repository exploration, multi-file changes, test-driven repair, and one-shot terminal automation. Install with the native installer, enter a project, and run claude.

**Trade-off** · The integrated harness is convenient but carries meaningful filesystem and shell authority. Permission configuration, project trust, and review of commands and diffs remain part of the operating model. Product behavior can evolve faster than third-party tutorials, so installed-version help and current official docs are the reliable interface.

[Play with this diagram](https://michi-koko-ai.github.io/miko-learning-town/harbor.html#benches/1) · [Claude Code overview](https://code.claude.com/docs/en/overview) · [How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works) · [Claude Code CLI reference](https://code.claude.com/docs/en/cli-reference)

## Claude Agent SDK

Claude Code's tools, loop, permissions, and context management embedded in Python or TypeScript applications

Michi embeds a read-only Claude agent in the town help desk so it can inspect public schedule files and stream an explanation.

```mermaid
flowchart LR
  S0["Receive question"]
  S1["Read schedule files"]
  S0 --> S1
  S2["Stream observations"]
  S1 --> S2
  S3["Return explanation"]
  S2 --> S3
```

**How the request moves**

1. The host application calls the SDK query interface with a prompt and options that define the working directory, allowed tools, permissions, hooks, and output behavior.
2. The SDK runs a bundled Claude Code binary in most supported installations and drives the same agent loop used by Claude Code.
3. The loop plans steps, calls built-in or custom tools, streams typed messages, and maintains session context.
4. The host consumes messages, handles approvals or user input, persists or resumes sessions, and can observe lifecycle events through hooks and OpenTelemetry.
5. Benign documented setup and run: pip install claude-agent-sdk, then run a Python script that iterates query(prompt="Explain the files in this folder", options=ClaudeAgentOptions(allowed_tools=["Read", "Glob", "Grep"]))

**Build** · Build a branded agent application with Claude Code's file, shell, web, MCP, skill, subagent, session, hook, and permission capabilities while owning the UI and orchestration policy.

**Use** · Use the SDK when a program needs Claude Code capabilities as a library in a process you operate. It is distinct from the direct Claude API client SDK, where the application implements its own tool loop.

**Trade-off** · The SDK brings a powerful computer-use harness into the host process boundary. The application must define permission behavior and deployment isolation. Anthropic's docs require API-key or supported cloud-provider authentication for third-party applications rather than reusing consumer claude.ai login or rate limits without approval.

[Play with this diagram](https://michi-koko-ai.github.io/miko-learning-town/harbor.html#benches/2) · [Claude Agent SDK overview](https://code.claude.com/docs/en/agent-sdk/overview) · [Claude Agent SDK quickstart](https://code.claude.com/docs/en/agent-sdk/quickstart) · [Claude Agent SDK agent loop](https://code.claude.com/docs/en/agent-sdk/agent-loop)

## OpenAI Codex CLI

OpenAI's open-source local coding agent and terminal harness

Koko asks Codex to explain the ticket service, then reviews every command and the final architecture summary without permitting edits.

```mermaid
flowchart LR
  S0["Load town rules"]
  S1["Inspect ticket code"]
  S0 --> S1
  S2["Trace service calls"]
  S1 --> S2
  S3["Review summary"]
  S2 --> S3
```

**How the request moves**

1. The CLI starts in a selected project and combines the prompt with repository instructions such as AGENTS.md and the active session context.
2. The harness lets the model inspect files, propose patches, run local commands, use configured MCP tools, and receive each result as evidence for the next step.
3. Sandbox and permission settings determine writable roots and when an action requires approval.
4. The interactive transcript exposes commands and diffs for steering and review. Non-interactive codex exec exposes the same kind of run to scripts and CI.
5. Benign documented example: codex, then prompt Tell me about this project. For automation, use codex exec "Summarize the architecture without editing files" with an appropriate read-only permission profile.

**Build** · Customize local behavior with AGENTS.md, skills, plugins, MCP, profiles, rules, and hooks. For products, use the official Codex SDK or app-server instead of scraping terminal output.

**Use** · Use Codex CLI for repository exploration, focused implementation, local review, and repeatable terminal or CI workflows. Install from the standalone installer, npm package @openai/codex, or Homebrew, then run codex.

**Trade-off** · Local execution inherits the risks of any coding agent that can edit and run commands. Sandbox and approval configuration are operational controls, while test output and a generated diff remain evidence to inspect rather than proof that a change is correct.

[Play with this diagram](https://michi-koko-ai.github.io/miko-learning-town/harbor.html#benches/3) · [OpenAI Codex repository](https://github.com/openai/codex) · [Codex CLI documentation](https://developers.openai.com/codex/cli) · [Codex as a platform](https://developers.openai.com/blog/codex-as-a-platform)

## OpenAI Agents SDK

OpenAI's supported programmable runner for tools, handoffs, guardrails, sessions, and tracing; Swarm is a legacy educational predecessor

A town triage agent hands a history question to Michi and a counting question to Koko, then the chosen specialist answers.

```mermaid
flowchart LR
  S0["Receive question"]
  S1["Classify topic"]
  S0 --> S1
  S2["Handoff specialist"]
  S1 --> S2
  S3["Return answer"]
  S2 --> S3
```

**How the request moves**

1. Define an Agent with a name, instructions, optional output schema, tools, guardrails, and handoff targets.
2. Call Runner.run, Runner.run_sync, or Runner.run_streamed with the starting agent and input.
3. The runner invokes the model. A final output ends the run, a handoff changes the active agent, and tool calls execute before the loop invokes the model again.
4. A max-turn limit and guardrail tripwires bound the run. Sessions, explicit input history, or Responses API continuation IDs can carry state across turns.
5. Benign documented example: pip install openai-agents, then define Agent(name="History Tutor", instructions="Answer history questions clearly.") and print((await Runner.run(agent, "When did the Roman Empire fall?")).final_output).

**Build** · Build single-agent or multi-agent applications with function tools, hosted tools, MCP, agent-as-tool manager patterns, handoffs, guardrails, structured outputs, sessions, and tracing.

**Use** · Use the Agents SDK when an application should own its product surface while delegating loop execution, tools, handoffs, and conversation-state mechanics to a library.

**Trade-off** · Handoffs transfer conversation control, while agents-as-tools keep the manager in control and pass generated input. Choosing the wrong pattern can lose ownership clarity or carry too much context. OpenAI marks Swarm as experimental and educational and states that the Agents SDK replaces it for production use.

[Play with this diagram](https://michi-koko-ai.github.io/miko-learning-town/harbor.html#benches/4) · [OpenAI Agents SDK quickstart](https://openai.github.io/openai-agents-python/quickstart/) · [OpenAI Agents SDK Runner reference](https://openai.github.io/openai-agents-python/ref/run/) · [OpenAI Agents SDK agents and orchestration](https://openai.github.io/openai-agents-python/agents/) · [OpenAI Swarm repository and replacement notice](https://github.com/openai/swarm)

## Google Gemini CLI

Google's open-source terminal agent with a TypeScript CLI front end and reusable core

Michi asks Gemini CLI to summarize the harbor README while its policy allows file reads and blocks shell mutations.

```mermaid
flowchart LR
  S0["Load GEMINI.md"]
  S1["Read harbor README"]
  S0 --> S1
  S2["Apply tool policy"]
  S1 --> S2
  S3["Print summary"]
  S2 --> S3
```

**How the request moves**

1. The packages/cli layer accepts interactive or headless input and renders the terminal interface.
2. The packages/core layer builds prompts from conversation history, tool definitions, settings, and hierarchical GEMINI.md context, then communicates with the Gemini API.
3. When the model requests a tool, the core evaluates policy and confirmation requirements, executes allowed file, shell, search, or MCP tools, and returns results to the model.
4. The core manages session state and can compress long histories. Sandboxing and trusted-folder settings constrain local actions.
5. Benign documented example: gemini -p "summarize README.md"

**Build** · Extend Gemini CLI with extensions, skills, hooks, GEMINI.md context, MCP servers, policy rules, and its developing programmatic SDK. The repository separates the user-facing package from the core API and tool runtime.

**Use** · Use Gemini CLI for terminal code understanding, content review, shell-assisted workflows, and headless automation. Install with npm install -g @google/gemini-cli and authenticate with a supported Google service.

**Trade-off** · File mutation and shell commands cross a significant trust boundary. The documented default confirmation, policy engine, trusted folders, and optional sandbox reduce exposure only when configured and reviewed. Some features, including portions of subagents and the SDK, are documented as experimental or incomplete and should be checked against the installed release.

[Play with this diagram](https://michi-koko-ai.github.io/miko-learning-town/harbor.html#benches/5) · [Gemini CLI documentation](https://geminicli.com/docs/) · [Gemini CLI core architecture](https://geminicli.com/docs/core/) · [Gemini CLI tools and policy behavior](https://geminicli.com/docs/reference/tools/) · [Gemini CLI command reference](https://geminicli.com/docs/cli/headless/)

## Google Agent Development Kit

A code-first, multi-language toolkit and runtime for agents, graph workflows, sessions, evaluation, and deployment

Koko builds an ADK time helper that receives a city, calls the mock town-clock tool, records an event, and replies with the time.

```mermaid
flowchart LR
  S0["Ask city time"]
  S1["Run root agent"]
  S0 --> S1
  S2["Call clock tool"]
  S1 --> S2
  S3["Emit event"]
  S2 --> S3
  S4["Reply with time"]
  S3 --> S4
```

**How the request moves**

1. Define a root_agent with a model, name, description, instruction, and tools. Compose additional LLM agents, deterministic workflow agents, or explicit graph routes when needed.
2. A Runner begins an invocation using a session and configured services.
3. The runtime event loop calls agent execution logic, model and tool components emit events, and state changes are committed through session services.
4. Sequential, parallel, loop, collaborative, and graph workflows make control flow explicit. Evaluation, logging, metrics, and traces observe behavior outside the model prompt.
5. Benign documented example: pip install google-adk, run adk create my_agent, keep the generated time-tool example, then run adk run my_agent.

**Build** · Build model-backed agents, deterministic or dynamic graphs, multi-agent teams, tool integrations, session and memory services, evaluation suites, A2A services, and deployable runtimes in Python, TypeScript, Go, Java, or Kotlin.

**Use** · Use ADK when you need a broad agent application framework with explicit runtime, state, evaluation, and deployment concepts. The development web UI is useful for local debugging, while official docs caution that it is not a production server.

**Trade-off** · Its breadth creates more architectural surface than a small loop library. Choose explicit graph or workflow primitives only when their control and state benefits justify added structure, and select durable production services rather than treating the local development UI as deployment infrastructure.

[Play with this diagram](https://michi-koko-ai.github.io/miko-learning-town/harbor.html#benches/6) · [Google ADK Python quickstart](https://adk.dev/get-started/python/) · [Google ADK agents and workflow catalog](https://adk.dev/agents/) · [Google ADK runtime event loop](https://adk.dev/runtime/event-loop/) · [Google ADK Python repository](https://github.com/google/adk-python)

## LangGraph

A low-level graph runtime for explicit, long-running, stateful agent workflows

Michi draws a graph that asks Koko to add two ticket counts, routes to a calculator tool, and ends after the result returns.

```mermaid
flowchart LR
  S0["Receive counts"]
  S1["Model selects tool"]
  S0 --> S1
  S2["Add ticket counts"]
  S1 --> S2
  S3["Return result"]
  S2 --> S3
  S4["End graph"]
  S3 --> S4
```

**How the request moves**

1. Define a typed shared state and reducers that describe how node outputs update it.
2. Implement nodes for model calls, tools, deterministic application logic, or human decisions.
3. Connect nodes with fixed and conditional edges, including a terminal END path, then compile the graph.
4. Invoke the graph. A checkpointer can persist state so interrupts, human review, failures, and later resumes continue from a recorded boundary.
5. Benign documented example: pip install -U langgraph langchain langchain-anthropic, compile the quickstart calculator graph, then invoke it with HumanMessage(content="Add 3 and 4.").

**Build** · Build custom state machines that mix deterministic code with model-selected branches, tools, subgraphs, interrupts, durable checkpoints, memory, streaming, and human-in-the-loop control.

**Use** · Use LangGraph when explicit state and control flow are the product requirement, especially for long-running or pausable workflows. It can be used without LangChain, although official examples often use LangChain model and tool integrations.

**Trade-off** · LangGraph deliberately exposes lower-level orchestration. The graph, state schema, reducers, termination paths, checkpoint identity, and side-effect semantics belong to the application. A higher-level loop is faster when those controls are unnecessary.

[Play with this diagram](https://michi-koko-ai.github.io/miko-learning-town/harbor.html#benches/7) · [LangGraph overview](https://docs.langchain.com/oss/python/langgraph/overview) · [LangGraph calculator-agent quickstart](https://docs.langchain.com/oss/python/langgraph/quickstart) · [LangGraph repository](https://github.com/langchain-ai/langgraph)

## Microsoft Agent Framework

Microsoft's current successor to the archived AutoGen and Semantic Kernel agent stacks, with agents, tools, and graph workflows

Koko's Agent Framework weather helper calls a harmless mock forecast tool, streams the result, and returns a town forecast.

```mermaid
flowchart LR
  S0["Ask town weather"]
  S1["Request mock tool"]
  S0 --> S1
  S2["Stream tool result"]
  S1 --> S2
  S3["Answer visitor"]
  S2 --> S3
  S4["Close client"]
  S3 --> S4
```

**How the request moves**

1. Create an Agent from a supported model client, then attach instructions and typed function tools.
2. Call run or run_stream with a task; the framework loops through model and tool calls until it reaches a final response or configured boundary.
3. Use a typed graph Workflow when multiple agents or functions need explicit routing, fan-out, fan-in, or human checkpoints.
4. Add conversations, middleware, telemetry, persistence, and responsible permission checks according to the deployment boundary.
5. Benign documented pattern: install agent-framework, create an agent from a configured chat client with a harmless get_weather tool, then await agent.run("What is the weather in cat town?").

**Build** · Build single agents, harness-style long-running agents, typed workflows, multi-agent orchestration, tools, MCP connections, conversations, middleware, telemetry, checkpoints, and hosting integrations.

**Use** · Use Agent Framework for new Microsoft-stack agent and workflow applications. Microsoft now marks AutoGen archived and directs new users here; use the migration guide for existing AutoGen systems.

**Trade-off** · The framework spans many providers and orchestration features, so applications still need explicit state, termination, evaluation, permission, and data-boundary design. AutoGen examples remain useful historically but should not be presented as the maintained production path.

[Play with this diagram](https://michi-koko-ai.github.io/miko-learning-town/harbor.html#benches/8) · [Microsoft Agent Framework overview](https://learn.microsoft.com/agent-framework/overview) · [AutoGen to Agent Framework migration guide](https://learn.microsoft.com/agent-framework/migration-guide/from-autogen) · [Archived AutoGen notice](https://microsoft.github.io/autogen/stable/index.html)

## Papers and engineering reports

### ReAct: Synergizing Reasoning and Acting in Language Models

Research paper. Interleaving model-generated reasoning traces with task-specific actions lets observations update the plan and connects language reasoning to external environments.

The authors evaluated ReAct against prompting baselines across question-answering and interactive decision-making tasks, using actions to query knowledge sources or environments between reasoning steps.

**Town example** · Michi reasons that the missing bell may be at the pier, checks the pier board, reads the observation, and chooses the next search from that evidence.

Form clue → Check pier board → Read observation → Choose next action

[Read the original](https://arxiv.org/abs/2210.03629)

### SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering

Research paper. The interface exposed to a language-model agent is an important part of software-engineering performance because it shapes how the model searches, edits, navigates, and tests a repository.

The work designed a software-engineering agent-computer interface and evaluated agents on real repository issues from SWE-bench, comparing interface and agent configurations while keeping the software task grounded in executable repositories.

**Town example** · Koko uses concise search, edit, and test commands to repair the town bell instead of pasting the whole repository into one prompt.

Search bell code → Open exact file → Apply small edit → Run bell test

[Read the original](https://arxiv.org/abs/2405.15793)

### SWE-bench: Can Language Models Resolve Real-World GitHub Issues?

Benchmark paper. Repository-level issue resolution can be evaluated as an end-to-end task in which a system must modify a real codebase rather than emit an isolated code snippet.

Each task pairs a real GitHub issue with a repository snapshot. A generated patch is evaluated with issue-specific and regression tests derived from the associated engineering change.

**Town example** · Michi receives a real ferry bug report, patches the saved repository snapshot, and passes both the new route test and old route tests.

Read ferry issue → Patch repository → Run issue test → Run regressions

[Read the original](https://arxiv.org/abs/2310.06770)

### Tau-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains

Benchmark paper. Agent evaluation should include multi-turn user interaction, domain policies, and state-changing API tools rather than scoring a final text answer alone.

The benchmark places a language agent in simulated retail and airline-style environments with databases, APIs, policy documents, and a simulated user, then grades task outcomes and policy compliance.

**Town example** · Koko helps a cat change a ferry ticket by asking for the missing date, checking policy, and calling the booking API once.

Hear change request → Ask missing date → Check town policy → Call booking tool → Grade outcome

[Read the original](https://arxiv.org/abs/2406.12045)

### How we built our multi-agent research system

Engineering report. An orchestrator-worker design can parallelize open-ended research when a lead agent decomposes work, specialized subagents search independently, and the lead synthesizes their evidence.

Anthropic describes a production research system in which a lead agent delegates parallel search tasks, subagents iteratively use tools and return findings, and evaluation and prompt changes address coordination and citation failures.

**Town example** · Lead cat Michi sends Koko to research ferries and another cat to research buses, then combines both cited reports into one travel plan.

Split travel question → Search in parallel → Return cited notes → Synthesize plan

[Read the original](https://www.anthropic.com/research/multi-agent-research-system)

### Harness engineering: leveraging Codex in an agent-first world

Engineering report. Repository structure, executable specifications, tests, validation, review loops, and feedback handling can make agent work more legible and reliable without placing every rule in one prompt.

OpenAI reports building an internal product with Codex by encoding repository guidance and validation, having agents review and respond to feedback, and iterating until automated and human checks were satisfied. It is an experience report rather than a controlled benchmark.

**Town example** · The town repository gives Koko a route spec, a validator, and a review checklist, so each ferry change leaves evidence the next agent can inspect.

Read route spec → Implement change → Run validator → Request review → Fix feedback

[Read the original](https://openai.com/index/harness-engineering/)

### Demystifying evals for AI agents

Evaluation guide. Agent evals benefit from separating outcome grading from process or transcript grading and from repeating tasks because agent trajectories vary between runs.

The guide constructs representative tasks, records the complete agent transcript and tool interactions, applies graders to outcomes and behavior, and uses repeated runs and failure categories to guide improvements.

**Town example** · Michi grades whether Koko booked one seat and separately checks whether she used the approved ticket tool, then repeats the case.

Run booking case → Grade final seat → Grade tool path → Repeat trial → Group failures

[Read the original](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)

### Durable AI

Engineering guide. Long-running agent loops need execution state outside model context so they can resume after crashes, network timeouts, retries, or multi-day waits for human input.

Temporal models the agent run as a durable Workflow whose Activities call models or tools and whose event history, timers, messages, retries, and human signals allow recovery from failure boundaries.

**Town example** · Koko's lantern workflow records the ticket check, survives a worker crash, waits overnight for Michi's approval, and resumes at the next step.

Check ticket → Record event → Worker crashes → Receive approval → Resume workflow

[Read the original](https://docs.temporal.io/ai)

### Build an Agent Improvement Loop with Traces, Evals, and Codex

Engineering cookbook. A harness can improve from real behavior when traces, recurring failure analysis, eval cases, implementation changes, and regression checks are connected in a repeatable loop.

The cookbook collects agent traces, analyzes recurring harness-level failures, produces an improvement report, hands bounded changes to a coding agent, and reruns evaluations after the harness changes.

**Town example** · Town traces show Koko often picks yesterday's timetable, so Michi adds a freshness check and reruns the saved timetable cases.

Collect town traces → Find stale-source bug → Add freshness check → Rerun eval cases

[Read the original](https://developers.openai.com/cookbook/examples/agents_sdk/agent_improvement_loop)

### Building effective agents

Engineering guide. Simple, composable workflow patterns are often preferable until a task truly needs model-directed autonomy, and agents should gather environmental ground truth after actions.

The guide presents prompt chaining, routing, parallelization, orchestrator-worker, evaluator-optimizer, and autonomous-agent patterns with conditions under which each pattern fits; it is practitioner guidance rather than a controlled comparative study.

**Town example** · Michi uses a fixed three-step closing workflow for the schoolhouse and saves an adaptive agent for the uncertain lost-kitten search.

Classify town task → Choose workflow → Run fixed steps → Verify completion

[Read the original](https://www.anthropic.com/research/building-effective-agents)

### Reflexion: Language Agents with Verbal Reinforcement Learning

Research paper. In the studied tasks, agents used linguistic feedback and stored verbal reflections in episodic memory to improve later trials without updating model weights.

The authors evaluated Reflexion across sequential decision-making, coding, and language-reasoning tasks, and ran ablations over feedback signals, incorporation methods, and agent types.

**Town example** · Koko fails to find the moon key, writes that she ignored the bell clue, and uses that reflection to check the bell tower first on the next trial.

Attempt key quest → Receive failure signal → Write verbal reflection → Store episode → Retry with lesson

[Read the original](https://arxiv.org/abs/2303.11366)

### Agentless: Demystifying LLM-based Software Engineering Agents

Research paper. On the paper's SWE-bench Lite setup, a simple fixed three-phase pipeline offered a competitive alternative to more complex autonomous software agents; the result is benchmark-specific, not a general proof that agents are unnecessary.

Agentless localized relevant code, generated candidate repairs, and validated patches without allowing the model to choose arbitrary future actions or operate a general tool loop, then evaluated the pipeline on SWE-bench Lite.

**Town example** · Instead of roaming the whole bell repository, Michi localizes the broken chime file, drafts a few repairs, and validates the candidate patches.

Read bell issue → Localize code → Generate repairs → Validate patches

[Read the original](https://arxiv.org/abs/2407.01489)

### Why Do Multi-Agent LLM Systems Fail?

Research paper. The study's annotated multi-agent traces supported a failure taxonomy spanning system design, inter-agent misalignment, and task verification; it diagnoses the sampled systems rather than proving every multi-agent design will fail.

The authors built MAST through expert-guided analysis, then applied it to more than 1,600 annotated traces from seven multi-agent frameworks across coding, mathematics, and general-agent tasks.

**Town example** · Three route cats each return plausible notes, but nobody checks that their pier numbers agree, so the joined plan sends the visitor to the wrong dock.

Delegate route tasks → Return agent notes → Join unchecked claims → Observe wrong dock → Label failure mode

[Read the original](https://arxiv.org/abs/2503.13657)

## Visual glossary

[Tap any step in the interactive glossary](https://michi-koko-ai.github.io/miko-learning-town/harbor.html#research).

### Agent

A system in which a model can choose actions, observe results, and continue toward a goal within application-defined tools, permissions, state, and stopping rules.

Koko chooses whether to check the pier board or ticket ledger, reads the result, and continues until the ferry question is answered.

Receive goal → Choose action → Read result → Continue or stop

[Agent patterns](https://www.anthropic.com/research/building-effective-agents)

### Agent harness

The software around a model that manages prompts and context, exposes tools, executes actions, records state, applies permissions, and decides how the loop continues or ends.

Michi's harness gives Koko a schedule tool, blocks private ledgers, records each step, and stops after a sourced answer.

Load context → Expose safe tools → Run chosen tool → Record result → Enforce stop

[The Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/)

### Agent loop

The repeated cycle of invoking a model, interpreting a final answer or action request, executing allowed tools, returning observations, and stopping on a terminal condition or limit.

Koko asks for the ferry board, receives 17:00, and answers the passenger instead of calling another tool.

Invoke model → Request board tool → Return 17:00 → Answer and stop

[ReAct](https://arxiv.org/abs/2210.03629)

### Agent-computer interface

The commands, observations, formats, and feedback through which an agent interacts with a computer environment. Interface design can change how effectively the same model performs a task.

Michi gives Koko precise search, open, edit, and test controls for the bell code instead of one giant terminal transcript.

Search symbol → Open small region → Edit exact lines → Run focused test

[SWE-agent](https://arxiv.org/abs/2405.15793)

### Tool call

A structured model request for the application to invoke a named capability with arguments. The application validates authorization and execution before returning a result.

Koko requests lookup_departure with Bell Pier, today, and outbound, then the town app validates and runs it.

Select tool → Fill arguments → Validate request → Execute lookup

[Function calling](https://developers.openai.com/api/docs/guides/function-calling)

### Observation

A tool result or environmental fact returned to the agent loop so the next decision can be based on what actually happened.

The board tool returns Bell Pier outbound at 17:00, giving Michi current evidence for the announcement.

Call board tool → Receive 17:00 → Attach source → Use in answer

[ReAct](https://arxiv.org/abs/2210.03629)

### Context window

The bounded model input space shared by instructions, conversation history, tool definitions, tool results, retrieved evidence, and room for the next output.

Koko packs the passenger goal, one current timetable, and reply space into her token satchel, leaving an old poem behind.

Count token budget → Keep current goal → Keep fresh evidence → Reserve reply space

[Effective context engineering](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)

### Compaction

Replacing older context with a smaller representation so a long session can continue. Compaction saves tokens but can lose details unless the original record is retained elsewhere.

Michi summarizes ten old ferry turns into verified facts while retaining the full travel journal for later inspection.

Select old turns → Summarize key facts → Keep recent turns → Store full journal

[Effective context engineering](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)

### Session

The application-level record that groups turns, messages, tool events, configuration, and continuation state for one ongoing interaction.

Koko reopens yesterday's named ferry session and sees its questions, board lookups, and unfinished accessibility task.

Open session → Load prior turns → Restore tool state → Continue task

[Pi AgentSession implementation](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/src/core/agent-session.ts)

### Checkpoint

A persisted snapshot of workflow state at a defined boundary that allows replay, inspection, interruption, or resume. It does not by itself prove whether an external side effect occurred.

Michi checkpoints before booking a seat, but after a timeout still checks the ticket office because the checkpoint cannot prove the booking failed.

Save local state → Call ticket office → Lose reply → Reconcile receipt

[LangGraph persistence](https://docs.langchain.com/oss/python/langgraph/persistence)

### Durable execution

Execution that records progress outside the worker process so a workflow can resume after crashes, delays, retries, or human waits without restarting all completed work.

Koko records two lantern checks, survives a worker crash, and resumes at lantern three instead of repeating the first two.

Check lantern one → Record progress → Worker crashes → Replay history → Resume lantern three

[Temporal durable execution](https://docs.temporal.io/encyclopedia/durable-execution)

### Handoff

A control transfer in which another agent becomes responsible for the conversation or task. A good handoff defines the destination, relevant context, and final-answer ownership.

Koko transfers a refund request and its verified ticket number to Michi, who becomes responsible for the final reply.

Detect refund topic → Pack ticket context → Transfer to Michi → Michi owns reply

[Agents SDK orchestration](https://openai.github.io/openai-agents-python/multi_agent/)

### Agent as tool

A manager pattern in which one agent calls a specialist through a tool interface and retains responsibility for the surrounding conversation and final synthesis.

Michi keeps the passenger conversation, calls Koko as a timetable specialist, and blends her result into the final route plan.

Michi receives request → Call Koko tool → Receive schedule → Michi synthesizes

[Agents SDK orchestration](https://openai.github.io/openai-agents-python/multi_agent/)

### Graph workflow

An orchestration model that represents steps as nodes, transitions as edges, and execution data as explicit shared state.

The town graph routes a valid ticket to booking, an invalid ticket to correction, and both paths to one final answer node.

Read ticket state → Choose route → Book or correct → Join answer node

[LangGraph overview](https://docs.langchain.com/oss/python/langgraph/overview)

### Guardrail

A programmable check that can validate inputs, outputs, or actions and stop or redirect a run when a stated policy is violated.

A guardrail blocks Koko from placing a private guest list in a public festival announcement.

Draft announcement → Scan private data → Trip guardrail → Remove guest list

[Agents SDK guardrails](https://openai.github.io/openai-agents-python/guardrails/)

### Approval boundary

A point before a consequential action where the system presents concrete intent and waits for authorized human or policy approval.

Koko drafts an invitation, shows Michi the exact recipient and text, and sends only after Michi approves.

Draft message → Preview exact send → Request approval → Send once

[Claude Code permissions](https://code.claude.com/docs/en/permissions)

### Sandbox

An isolated execution environment with constrained files, processes, network, or credentials that limits the impact of tool actions.

Michi lets Koko test the lantern script inside a container that can see only a copied town folder and no secrets.

Copy town fixture → Enter sandbox → Run lantern test → Discard sandbox

[Codex sandboxing](https://developers.openai.com/codex/agent-approvals-security)

### Trace

A linked record of one run's model calls, tool calls, handoffs, timings, results, and errors, usually organized into nested spans.

Koko follows one ferry request from retrieval through model and booking spans to find the slow storage call.

Start ferry trace → Open retrieval span → Inspect storage child → Find bottleneck

[OpenTelemetry traces](https://opentelemetry.io/docs/concepts/signals/traces/)

### Evaluation

A repeatable test that runs an agent on representative cases and grades outcomes, trajectories, policy compliance, cost, latency, or other explicit criteria.

Michi runs 20 saved timetable cases and grades correctness, tool choice, and duplicate bookings.

Load fixed cases → Run town agent → Grade outcomes → Compare failures

[Demystifying agent evaluations](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)

### Idempotency key

A stable identifier for one intended external operation that lets a service recognize retries and return the prior result instead of applying the effect twice.

Koko retries seat 12 with key R-42; the office returns the original receipt instead of making a second booking.

Create key R-42 → Attempt booking → Lose reply → Retry same key → Return one receipt

[Temporal activity idempotency](https://docs.temporal.io/activity-definition#idempotency)

### Model Context Protocol

An open protocol for clients to discover and invoke server-provided tools, resources, and prompts while keeping transport and authorization responsibilities explicit.

The town client discovers Koko's public map resource and schedule tool, then calls only the authorized tool.

Connect client → Discover capabilities → Check authority → Call schedule tool

[MCP architecture](https://modelcontextprotocol.io/docs/learn/architecture)

### Termination condition

A rule that ends a run on success, failure, user cancellation, exhausted budget, elapsed deadline, maximum turns, or another declared terminal state.

The lost-kitten scout stops when the kitten is found or after two failed searches and asks Michi for help.

Set two-search limit → Search first clue → Check success → Stop or escalate

[Building effective agents](https://www.anthropic.com/research/building-effective-agents)

### Benchmark

A fixed task collection, environment, and scoring procedure used to compare systems. A benchmark score applies to that setup and does not automatically establish production reliability.

Michi compares two agents on the same 20 ferry cases under the same tools and scoring rules.

Freeze case set → Run agent A → Run agent B → Score same rubric

[SWE-bench](https://arxiv.org/abs/2310.06770)

### Human in the loop

A workflow design in which a person can provide missing judgment, approve an action, correct state, or steer execution at an explicit checkpoint.

Koko pauses before a refund; Michi reviews the ticket and approves or corrects the amount.

Prepare refund → Pause workflow → Michi reviews → Approve or correct → Resume action

[Durable interrupts in LangGraph](https://docs.langchain.com/oss/python/langgraph/interrupts)

### Skills and progressive disclosure

A skill packages reusable instructions in SKILL.md and keeps scripts, references, and assets nearby. Progressive disclosure loads brief metadata first, full instructions only when activated, and supporting resources only when the task needs them.

Michi sees the ferry-poster skill name, activates it for a poster request, then opens only the color reference needed for this design.

Scan skill metadata → Activate poster skill → Load instructions → Open color reference

[Agent Skills specification](https://agentskills.io/specification)

### Hooks

Hooks are configured handlers that run at declared lifecycle events around an agent session or tool action. They can observe, annotate, approve, block, or transform behavior, but their scope and failure semantics must be explicit.

Before Koko sends a shell command, a hook checks for the protected lighthouse folder and blocks the command if it appears.

Propose shell command → Match pre-tool hook → Inspect target path → Allow or block

[Claude Code hooks reference](https://code.claude.com/docs/en/hooks)

### Provider adapter

A provider adapter translates one harness-level model interface into a provider's authentication, request format, streaming events, errors, and model catalog, allowing the loop to remain provider-neutral while preserving provider-specific options.

Koko changes the town narrator from one model provider to another while the same bell tool and event loop keep working.

Choose town model → Resolve provider auth → Translate request → Normalize stream events

[Pi unified LLM API and providers](https://github.com/earendil-works/pi/tree/main/packages/ai)

### Pi steering versus follow-up

In Pi agent-core 0.79.3, the current tool batch finishes before queued steering reaches the next model call. A follow-up waits until the agent would otherwise stop. At Ribbon Bell Post you can ring inside a read tool and inspect which address the next dispatch actually uses.

While Koko checks ferries, Michi steers her away from the closed east pier and queues a follow-up asking for a final accessibility summary.

Run ferry tools → Steer after tool round → Finish revised task → Inject follow-up → Summarize access

[Pi 0.79.3 agent steering and follow-up](https://github.com/earendil-works/pi/blob/v0.79.3/packages/agent/README.md)

### Tool schema

A tool schema is a machine-readable contract for a tool's name, purpose, input fields, types, and constraints. The model uses it to form a request, and the harness validates arguments before invoking implementation code.

The ferry lookup schema requires route_id as text and travel_date in date form, so Koko cannot silently swap the two.

Publish tool contract → Model fills fields → Validate arguments → Call ferry lookup

[OpenAI Agents SDK function tools](https://openai.github.io/openai-agents-python/tools/#function-tools)

### Instruction scope and AGENTS.md

Instruction scope determines which repository guidance applies to a file or task. Codex composes global guidance with AGENTS.md files along the path from repository root toward the working directory, with deeper applicable files taking precedence.

Michi edits harbor/maps/tide.ts, so root town rules apply first and the nearer harbor/maps/AGENTS.md adds tide-map checks.

Locate target file → Read root guidance → Walk toward target → Apply nearest rules

[Codex custom instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md)

### Workspace isolation and worktrees

Workspace isolation gives concurrent tasks separate writable directories. Git worktrees attach additional working trees to one repository so branches can be edited independently, while shared repository state and external services still require coordination.

Michi repairs ferry fares in one worktree while Koko updates bell tests in another, preventing their uncommitted files from colliding.

Create task branch → Add linked worktree → Edit isolated files → Review shared changes → Integrate branch

[Git worktree documentation](https://git-scm.com/docs/git-worktree)

### Cancellation and deadline

Cancellation asks in-flight work to stop, immediately or at a safe boundary; a deadline turns elapsed time into that stop decision. Cooperative cancellation requires model, tool, retry, and cleanup code to honor the signal, and per-call timeouts do not automatically bound an entire run.

When the harbor closes, Michi gracefully cancels Koko after the current timetable tool finishes; a slow weather tool has its own two-second deadline.

Start streamed run → Set tool deadline → Receive harbor close → Cancel after turn → Persist clean state

[OpenAI Agents SDK streamed-run cancellation](https://openai.github.io/openai-agents-python/ref/result/#agents.result.RunResultStreaming.cancel)

### Fan-out and fan-in

Fan-out sends independent subproblems to concurrent branches; fan-in waits for their declared results and combines them. It reduces elapsed time only when work is genuinely parallel and aggregation rules handle missing, late, or conflicting outputs.

Michi sends ferry, bus, and walking research to three cats at once, then joins their cited notes into one route plan.

Split route research → Read tide → Read ferry → Read ramp → Join source slips

[Google ADK parallel workflow](https://adk.dev/agents/workflow-agents/parallel-agents/)

### Backpressure

Backpressure prevents a fast producer from overwhelming a slower consumer by bounding buffers and making production pause, await capacity, shed work, or reject inputs. Without it, event streams and tool queues can grow until latency or memory becomes unsafe.

Koko produces map events faster than the town screen can draw, so the stream pauses at a full buffer and resumes after the screen drains it.

Produce map event → Fill bounded buffer → Pause producer → Drain to screen → Resume safely

[Node.js backpressuring in streams](https://nodejs.org/learn/modules/backpressuring-in-streams)

### Structured output

Structured output constrains a final model response to a declared type or schema so application code can validate and consume fields directly. It improves interface reliability but does not prove that the field values are factually correct.

Koko returns a FerryPlan with departure, pier, and accessible fields, and the game rejects any response that lacks one.

Declare FerryPlan → Generate typed response → Validate all fields → Render town card

[OpenAI Agents SDK output types](https://openai.github.io/openai-agents-python/agents/#output-types)

### Agent-to-Agent task protocol (A2A)

A2A is an open protocol for discovering remote agents and exchanging task-oriented messages, status updates, artifacts, and streaming or asynchronous results. It complements tool protocols: the remote party remains an autonomous agent rather than exposing only a function call.

Michi discovers Koko's harbor agent card, sends a route-planning task, watches status updates, and receives a map artifact.

Discover agent card → Create route task → Stream task status → Receive map artifact

[A2A Protocol documentation](https://a2a-protocol.org/latest/)
