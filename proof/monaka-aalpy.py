"""Run with Python 3.11 and aalpy==1.6.1 to fit an independent kitchen model."""

import sys
from pathlib import Path
from importlib.metadata import version
from aalpy.automata import Dfa
from aalpy.SULs import AutomatonSUL
from aalpy.oracles import PerfectKnowledgeEqOracle
from aalpy.learning_algs import run_Lstar

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "dist" / "examples"))
from monaka_learn import ACTIONS, KITCHEN, READY, distinguish  # noqa: E402

reference = Dfa.from_state_setup(
    {
        str(i): (i in READY, dict(zip(ACTIONS, map(str, next_states))))
        for i, next_states in enumerate(KITCHEN)
    }
)
sim = AutomatonSUL(reference)
oracle = PerfectKnowledgeEqOracle(list(ACTIONS), sim, reference)
machine, stats = run_Lstar(
    list(ACTIONS), sim, oracle, "dfa", return_data=True, print_level=0
)
states = [machine.initial_state] + [
    s for s in machine.states if s is not machine.initial_state
]
tab = [tuple(states.index(s.transitions[a]) for a in ACTIONS) for s in states]
ready = {i for i, s in enumerate(states) if s.is_accepting}
assert len(states) == 4 and distinguish(KITCHEN, READY, tab, ready) is None
print(
    "AALpy",
    version("aalpy"),
    "recovered an exactly equivalent",
    len(states),
    "state machine.",
)
print({k: v for k, v in stats.items() if "time" not in k})
