# Replay Koko’s shrine shift

Open a terminal in this folder. The game’s witness book comes from the reward chest after the Mirror Kitsune duel. Place that JSON file beside the replay engine.

```sh
node shrine.mjs kitsunebi-witnesses.json
```

The engine checks the four rehearsals and replays every duel ticket. Try changing the final coin count in a copy of your book and run it again.

## Compare the tool and the runtime

Node 25 and Pi coding agent 0.79.3 ran the six captured trials. Supply the installed package directory, which contains the Pi core and AI packages under its node_modules directory. Both cats use a local scripted model and independent database connections. Compare the new ledger with `pi-coins.json`.

```sh
node pi-coins.mjs /path/to/pi-coding-agent > my-coins.json
```

## Check safety and liveness

Use Python 3, Java and a TLC distribution. Set `TLA_JAR` to the absolute path of your `tla2tools.jar`. Set `TLA_JAVA` when your Java executable is outside PATH. Run the following in a working copy. The first runner writes `results.json`, and the second writes `invite-checks.json`.

```sh
python3 verify.py
python3 verify_invites.py
```

Read one failing liveness trace. At the repeated state, can Koko actually pick up a coin? Try the recorded invitation under a blinking gate. Then inspect the permanently closed gate and explain which promise still needs a person.
