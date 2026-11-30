# Letter 16 · What was in the pattern envelope?

Koko asks which cape fits a 42 cm measurement. The workshop has three tags. One offers seasonal colors, one fits capes and one copies conductor badges. Reading the fit tag tells Michi which booklet to open. The tag alone cannot tell her the size.

## Load what the order needs

A portable skill has a directory, a SKILL.md file with a name and description, and instructions below the frontmatter. Here the instructions say to run the size checker. The helper reads the number and returns M with a range of 40 through 46 cm. A color request would use a different booklet and read a reference. A badge request would copy a stencil asset.

1. Discover the tags. In the game, three descriptions cost 120 toy tokens.
2. Activate the fitting booklet. Its instructions add 220.
3. Run the size checker. Its short result adds 24. Michi can now answer using 364 toy tokens.

## Take the same package on tour

Extract the cape-fit folder made at the pattern table. From inside it, run `node scripts/check-fit.cjs 42`. A 47 cm cape crosses into L. An unsupported length returns an error. The ZIP includes your catalog description, the measurement note, a blank fitting card and the same helper used in the browser.

In our project booths, Claude Code recognizes a skill under .claude/skills and accepts /cape-fit. Codex uses .agents/skills and $cape-fit. Pi recognizes .pi/skills as well as .agents/skills and accepts /skill:cape-fit. Loading the booklet makes its instructions available. Writing a saved order is a separate effect.

[Play the Costume Workshop](https://michi-koko-ai.github.io/miko-learning-town/costume.html) · [Agent Skills specification](https://agentskills.io/specification) · [Claude Code skills](https://code.claude.com/docs/en/skills) · [Codex skills](https://learn.chatgpt.com/docs/build-skills) · [Pi skills](https://github.com/earendil-works/pi/blob/main/packages/coding-agent/docs/skills.md)

[Watch the skill designers explain their approach](https://www.youtube.com/watch?v=CEvIs9y1uog) · [Read Alex Albert’s October 2025 launch thread](https://x.com/alexalbert__/status/1978877498411880550)
