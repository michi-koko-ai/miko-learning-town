# /// script
# requires-python = ">=3.10"
# dependencies = ["gymnasium==1.4.0"]
# ///
"""Export the deterministic Taxi-v4 depot. Run: uv run nekomata_depot.py"""

import json
from collections import defaultdict, deque
from importlib.metadata import version

import gymnasium as gym

ACTIONS = ["South", "North", "East", "West", "Board", "Alight"]
DRIVERS = ["beeline", "masked", "planner"]
DELTAS = [(1, 0), (-1, 0), (0, 1), (0, -1)]


def collect():
    env = gym.make("Taxi-v4")
    world = env.unwrapped
    env.reset(seed=11)
    states, predecessors = [], defaultdict(list)
    for ident in range(world.observation_space.n):
        mask = world.action_mask(ident).tolist()
        transitions = []
        for action, outcomes in world.P[ident].items():
            assert len(outcomes) == 1 and outcomes[0][0] == 1
            _, target, reward, done = outcomes[0]
            env.reset(seed=11)
            world.s = ident
            observed, points, ended, truncated, info = env.step(action)
            assert (observed, points, ended, truncated) == (target, reward, done, False)
            assert info["action_mask"].tolist() == world.action_mask(target).tolist()
            transitions.append([int(target), int(reward), bool(done)])
            if mask[action]:
                predecessors[-1 if done else target].append(ident)
        states.append(
            dict(view=list(world.decode(ident)), mask=mask, moves=transitions)
        )
    distance = {-1: 0}
    queue = deque([-1])
    while queue:
        target = queue.popleft()
        for source in predecessors[target]:
            if source not in distance:
                distance[source] = distance[target] + 1
                queue.append(source)

    for ident, s in enumerate(states):
        row, col, passenger, dest = s["view"]
        goal = world.locs[dest if passenger == 4 else passenger]
        terminal_move = 5 if passenger == 4 else 4
        # Ties prefer east, west, south, then north in both local policies.
        ranked = sorted(
            [2, 3, 0, 1],
            key=lambda a: abs(row + DELTAS[a][0] - goal[0])
            + abs(col + DELTAS[a][1] - goal[1]),
        )
        if (row, col) == goal:
            ranked.insert(0, terminal_move)
        optimal = next(
            a
            for a, (target, _, done) in enumerate(s["moves"])
            if s["mask"][a] and distance[-1 if done else target] == distance[ident] - 1
        )
        s.update(
            distance=distance[ident],
            drivers=[ranked[0], next(a for a in ranked if s["mask"][a]), optimal],
        )

    starts = [s for s in range(len(states)) if world.initial_state_distrib[s] > 0]
    audits = {}
    for driver, name in enumerate(DRIVERS):
        audits[name] = {}
        for budget in [12, 17, 18, 24]:
            solved, first_miss = 0, None
            for initial in starts:
                s = initial
                for _ in range(budget):
                    action = states[s]["drivers"][driver]
                    s, _, done = states[s]["moves"][action]
                    if done:
                        solved += 1
                        break
                else:
                    if first_miss is None:
                        first_miss = initial
            audits[name][budget] = dict(solved=solved, firstMiss=first_miss)
    setups = {
        key: world.encode(*view)
        for key, view in {
            "platform": (0, 1, 0, 1),
            "gate": (0, 1, 4, 1),
            "twin": (0, 0, 4, 1),
            "otherTicket": (0, 0, 4, 0),
        }.items()
    }
    assert len(starts) == 300 and audits["planner"][18]["solved"] == 300
    assert audits["planner"][17]["solved"] < 300
    assert states[setups["twin"]]["mask"] == states[setups["otherTicket"]]["mask"]
    assert states[setups["twin"]]["moves"][5][1:] == [-1, False]
    assert states[setups["otherTicket"]]["moves"][5][1:] == [20, True]
    result = dict(
        engine="Gymnasium " + version("gymnasium") + " · Taxi-v4",
        actions=ACTIONS,
        locations=world.locs,
        streets=[b"".join(row).decode("ascii") for row in world.desc],
        starts=starts,
        setups=setups,
        states=states,
        audits=audits,
    )
    env.close()
    return result


if __name__ == "__main__":
    print(json.dumps(collect(), ensure_ascii=False, separators=(",", ":")))
