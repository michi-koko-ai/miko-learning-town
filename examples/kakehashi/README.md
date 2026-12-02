# Kakehashi Ticket Bridge

Replay the local experiments behind [the bridge](https://michi-koko-ai.github.io/miko-learning-town/kakehashi.html). Koko’s call and Hana’s call return in reverse order. Follow the call ID to check which result belongs to which guest.

Run `python3 ledger.py replay.json` to repeat the eight SQLite experiments in separate processes. Run `npm install --no-save @earendil-works/pi-ai@0.79.3` in an isolated directory containing `capture.mjs` and `paw.png`, then `node capture.mjs replay.json` to repeat the nine local request captures. Alternatively set `PI_AI_ENTRY` to an installed copy’s absolute `dist/index.js` path. Every history is a written game fixture. The experiment stops after constructing the outgoing request, before transport. The text-only receiver is a simulated capability setting.

[Pi handoffs](https://github.com/earendil-works/pi/tree/main/packages/ai#cross-provider-handoffs) · [OpenAI function calls](https://developers.openai.com/api/docs/guides/function-calling) · [Anthropic tool results](https://platform.claude.com/docs/en/agents-and-tools/tool-use/handle-tool-calls) · [AWS on safe retries](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/).
