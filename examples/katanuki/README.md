# Katanuki Candy Counter workshop

Start with one sweet. Taking it must return one bag, and the next successful take requires a refill. A read returns the number left on the tray. The recorder numbers each tool invocation and response on one clock.

## Run the recorded cases

Unzip all files in the same directory. With Go 1.24 or newer, run the following commands. Go downloads the pinned Porcupine v1.3.1 dependency on the first run.

```sh
go run . puzzles.json agents.json
node check-book.mjs --ferry-histories > ferry.json
go run . ferry.json
```

The first run checks eight teaching tickets and four measured Pi histories. The second checks six possible readings of three wet ferry slips. These ferry calls all completed. The smudge hides a returned value whose two possibilities are given in each puzzle.

## Replay two Pi helpers

The capture used Node 25 and Pi coding agent 0.79.3. Pass the absolute path to the installed package. Its node_modules directory supplies pi-ai and pi-agent-core. The scripted model gets one tool call per guest. Each tool opens a separate SQLite connection.

```sh
node pi-counter.mjs /path/to/pi-coding-agent > my-agents.json
go run . my-agents.json
```

Both desk clerks can see one candy before either starts wrapping. In the split implementation both write zero and both return a bag. The guarded decrement hands out one bag. The example covers completed tool calls against one tray. A production tool that changes a tray and persists a separate booking record would also need a transaction or a recovery protocol for a crash between those changes.

## Check your own rewards

Download the reward from the game and run its replay below.

```sh
node check-book.mjs /path/to/tanuki-candy-passport.json
node check-book.mjs /path/to/kappa-ferry-pass.json
```

The first checks your orders against the original published receipts. The second checks both possible readings at each landing and whether the conclusion about the smudge follows from them.
