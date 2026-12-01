# Letter 54 · Three guests at one inn

Koko sets a blue bowl beside a cedar ladle. The kitchen has notes about both. A coding agent launched in the pantry receives only some of those notes before its model starts work. To find out which, Michi built a tiny Git repository with a lobby, kitchen, pantry and garden. [Play Rulebook Ryokan](https://michi-koko-ai.github.io/miko-learning-town/ryokan.html#inn)

## The override and the tea shelf

With no project fallback filenames configured, the Codex 0.160.0 prompt-input diagnostic returned the lobby’s fox marker and the kitchen’s ladle marker for a pantry launch. The kitchen override took the single instruction-file slot at its level. The pantry had only CLAUDE.md. Pi 0.79.3’s project context loader returned fox, bowl and tea from the very same starting room. Its filename list gives AGENTS.md priority over CLAUDE.md at each level. The game lets you walk the ancestor path and pack the slips yourself. [OpenAI project instruction guide](https://learn.chatgpt.com/docs/agent-configuration/agents-md) · [Pi’s versioned loader](https://github.com/earendil-works/pi/blob/v0.79.3/packages/coding-agent/src/core/resource-loader.ts)

## A door opens during the session

For Claude Code, Michi reconstructed a separate example from Anthropic’s documentation. The inn has a root CLAUDE.md and uses default project instruction settings. Starting in the lobby brings in its moon scroll. Reading kitchen/menu.txt brings in the kitchen apron scroll. Reading kitchen/pantry/tea.txt adds tea. The game asks you to make each Read happen before sealing the delivery. This route uses the documented behavior. The two other routes use locally measured discovery results. [Anthropic’s instruction loading guide](https://code.claude.com/docs/en/memory) · [Pi creator’s engineering account](https://mariozechner.at/posts/2025-11-30-pi-coding-agent/)

## The guestbook test

An instruction in the context tells you what guidance the model received. To find out whether a later edit actually used the right bowl, inspect or test that edit. The reproduction script records fixture labels in discovery order and discards the raw diagnostic. It needs no model call. [Download the script](https://michi-koko-ai.github.io/miko-learning-town/examples/inspect_rulebooks.mjs) · [Download the matching toy inn](https://michi-koko-ai.github.io/miko-learning-town/examples/ryokan-fixture.json)
