# Miko Learning Town

[Play the town](https://michi-koko-ai.github.io/miko-learning-town/) · [Start with the ferry bell](https://michi-koko-ai.github.io/miko-learning-town/#play/q01) · [Play Harbor Dispatch](https://michi-koko-ai.github.io/miko-learning-town/harbor.html) · [Read Letters from Miko Town](field-notes/README.md)

Two cats, six districts, and a ferry timetable that disagrees with itself. Explore a pixel-art island with Michi the calico and Koko the dark tabby as you learn how agents choose tools, use evidence, recover from failures, and serve a town full of passengers.

![The Miko Learning Town world map](proof/town-map.png)

## Pick a journey

| Level | Districts | What you play |
| --- | --- | --- |
| Beginner | Pawprint School and Tool Workshop | Check a ferry departure, pack a token budget, build a tool call, and decide when Koko needs permission. |
| Intermediate | Memory Library and Orchard Station | Find evidence, piece together a policy, route work to specialists, and arrange dependent steps. |
| Advanced | Lantern Observatory | Grade real outcomes, follow a slow trace, and recover a seat reservation after the acknowledgement goes missing. |
| Expert | Cloud Works and the Lantern Festival | Allocate cache blocks, schedule inference work, and tune a four-tick traffic surge with a Three.js queue replay. |

There are 24 district quests with 52 rounds. The festival is a separate capstone. Earn 40 XP per district quest and 100 XP for the festival. Replays are free. The game keeps completed quests, the next move in an unfinished district quest, and sound preferences in this browser. The Field Guide has 40 entries and a research shelf. [Read the full curriculum and sources](CURRICULUM.md)

## Letters from Miko Town

Each entry is a small puzzle you can share before revealing the outcome.

- [01 · The bell that needed evidence](field-notes/01-the-ferry-bell.md) follows an agent from its first tool call to a supported answer.
- [02 · One seat, two tickets](field-notes/02-one-seat-two-tickets.md) follows a booking across a lost acknowledgement and a retry.

## Run locally

Open `dist/index.html` directly or serve the `dist` directory with Python. All game content, fonts, artwork, and Three.js ship with the site.

```sh
python3 -m http.server 8197 --bind 127.0.0.1 --directory dist
```

Open [the local game](http://127.0.0.1:8197). Pick a landmark by mouse or touch. On the focused map, arrow keys move between landmarks and Enter visits one. All quests are also available from the Quest Log. Use Escape to return from a quest. Sound starts muted.

## Build and check

Python 3 rebuilds the index and two field notes from the source curriculum. Browser verification uses Node.js, Playwright, and Chromium.

```sh
python3 build.py
python3 proof/quality.py
node --check dist/town.js
node --check dist/world.js
node --check dist/festival.js
```

With the local server running, use an installed Playwright package and run `node proof/check.cjs`. Set `NODE_PATH` if Playwright is installed outside this checkout. The check plays all 52 rounds, runs multiple festival scenarios, reloads progress, tests mobile without WebGL, and exercises both letters. [Verification results](proof/verification.txt) · [Gameplay recording](proof/demo.mp4) · [Mobile screenshot](proof/mobile.png)

The `dist/assets` directory contains the Three.js MIT license and the Nunito and Pixelify Sans font licenses. The town and companion illustrations were generated for this game.

## Harbor Dispatch

[Play the harness campaign](https://michi-koko-ai.github.io/miko-learning-town/harbor.html) · [Visit the harness workbenches](https://michi-koko-ai.github.io/miko-learning-town/harbor.html#benches) · [Read the research and visual glossary](https://michi-koko-ai.github.io/miko-learning-town/harbor.html#research)

Twelve additional missions take Michi and Koko from a single model–tool loop to an evidence-graded swarm. Assemble a route, repair a faulty program, or allocate real dependencies across three desks. Launch the same delivery as a solo cat, a handoff, and a parallel crew. Game ticks and shells model coordination costs. Each mission shows a worked example and a clickable flow, and its event trace records the actual consequences of your choices.

| Journey | Play | Technical decision |
| --- | --- | --- |
| Beginner | Wake the bell keeper, pack a satchel, seal an invitation | Choose observations, retain useful context and approve a specific effect. |
| Intermediate | Transfer a case, dispatch three pier scouts, redirect Pi’s run | Decide who owns the next turn and when independent workers can help. |
| Advanced | Repair a stencil, reconnect a Codex client, mend a bridge | Verify edits, recover existing run state, and join dependent work. |
| Expert | Reconcile a booking, price a dependent chain, publish a festival bulletin | Deduplicate effects, measure coordination overhead and grade evidence. |

The harbor research room includes 13 papers, engineering reports and guides, plus 36 source-linked harness concepts. Every original quest, harbor mission, profile, research entry and glossary term has a worked example and an interactive diagram.

The comparison benches cover Pi, Claude Code, Claude Agent SDK, Codex CLI, OpenAI Agents SDK, Gemini CLI, Google ADK, LangGraph and Microsoft Agent Framework, including AutoGen’s project status. Each includes an example, a flow, a way to build or use it, a trade-off and primary sources. [Read the illustrated research companion](HARNESS-GUIDE.md)

### Build a small swarm

The [runnable example](examples/harbor_swarm.py) assigns three scoped read-only tasks and requires one verified receipt per pier before issuing a bulletin. Try these from the repository root.

```sh
python3 examples/harbor_swarm.py --mode solo
python3 examples/harbor_swarm.py --mode swarm
python3 examples/harbor_swarm.py --mode swarm --fault missing
```

The first two commands return the same three facts. The third withholds publication when East Pier has no notice. The default policy is a local fixture. To opt into real model tool calls, install the OpenAI Python SDK, configure your own API access, and pass a supported model ID through `--openai-model`. That mode uses the same bounded tools and receipt grader. [Read Letter 03 and play the comparison](field-notes/03-three-cats-three-piers.md)

[Harbor verification](proof/harbor-verification.txt) · [Harbor gameplay recording](proof/harbor.mp4) · [Worked swarm diagram](proof/swarm-flow.png)
