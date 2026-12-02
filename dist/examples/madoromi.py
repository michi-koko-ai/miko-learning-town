"""Madoromi Star Slide. Install gymnasium==1.4.0.
python madoromi.py --archive star-book.json
python madoromi.py --journal madoromi-journal.json
"""

import argparse
import itertools
from pathlib import Path
import json
from functools import cache
from fractions import Fraction
import gymnasium as gym
from gymnasium import spaces

GAMMA = Fraction(4, 5)
ACTIONS = ("glide", "picnic", "wait")
PLACES = ("launch", "cloud", "summit", "blanket")


class StarSlide(gym.Env):
    """A two-hop slide. A ribbon order optionally includes its own deadline."""

    metadata = {"render_modes": []}

    def __init__(self, deadline=None):
        self.deadline = deadline
        self.action_space = spaces.Discrete(3)
        self.observation_space = (
            spaces.Discrete(4)
            if deadline is None
            else spaces.Tuple((spaces.Discrete(4), spaces.Discrete(deadline + 1)))
        )
        self.place = 0
        self.left = deadline
        self.finished = False

    def view(self):
        return self.place if self.deadline is None else (self.place, self.left)

    def reset(self, *, seed=None, options=None):
        super().reset(seed=seed)
        self.place = 0
        self.left = self.deadline
        self.finished = False
        return self.view(), {}

    def step(self, action):
        if self.finished or not self.action_space.contains(action):
            raise ValueError("Reset a finished ride and choose a legal action")
        reward = 0
        if action == 0:
            self.place += 1
            if self.place == 2:
                reward = 6
        if action == 1:
            self.place = 3
            reward = 2
        if self.deadline is not None:
            self.left -= 1
        self.finished = self.place >= 2 or self.left == 0
        return self.view(), reward, self.finished, False, {"place": PLACES[self.place]}


def ride(actions, *, deadline=None, film=None):
    base = StarSlide(deadline)
    env = base if film is None else gym.wrappers.TimeLimit(base, max_episode_steps=film)
    previous, _ = env.reset(seed=11)
    steps = []
    for action in actions:
        obs, reward, terminated, truncated, _ = env.step(ACTIONS.index(action))
        steps.append(
            dict(
                previous=previous,
                action=action,
                observation=obs,
                reward=reward,
                terminated=terminated,
                truncated=truncated,
            )
        )
        previous = obs
        if terminated or truncated:
            break
    env.close()
    return steps


@cache
def value(place, turns):
    if place >= 2 or turns == 0:
        return Fraction(0)
    # Within the finite ribbon contract both actions have a defined deadline.
    return max(
        Fraction(2),
        (6 if place == 1 else 0) + GAMMA * value(place + 1, turns - 1),
        GAMMA * value(place, turns - 1),
    )


def wire(obj):
    return json.loads(json.dumps(obj))


def reel(c, f, actions):
    return wire(
        {
            "contract": c,
            "film": f,
            "actions": list(actions),
            "frames": ride(actions, deadline=c or None, film=f or None),
        }
    )


def factory(c, f):
    base = StarSlide(c or None)
    return gym.wrappers.TimeLimit(base, max_episode_steps=f) if f else base


def vector_packet(c, f):
    from gymnasium.vector import SyncVectorEnv, AutoresetMode

    env = SyncVectorEnv([lambda: factory(c, f)], autoreset_mode=AutoresetMode.SAME_STEP)
    try:
        env.reset(seed=11)
        frames = ride(["glide", "glide"], deadline=c or None, film=f or None)
        for _ in frames:
            obs, reward, terminated, truncated, info = env.step([0])
        if not info["_final_obs"][0]:
            raise ValueError("Expected a final observation")
        returned = [int(x[0]) for x in obs] if c else int(obs[0])
        return wire(
            dict(
                contract=c,
                film=f,
                frames=frames,
                returned=returned,
                final=info["final_obs"][0],
                reward=int(reward[0]),
                terminated=bool(terminated[0]),
                truncated=bool(truncated[0]),
            )
        )
    finally:
        env.close()


def fit(records, merged):
    values = {}
    for _ in range(3):
        bins = {}
        for row in records:
            stop = row["terminated"] or (merged and row["truncated"])
            later = max(
                (v for (p, _), v in values.items() if p == row["observation"]),
                default=Fraction(0),
            )
            y = Fraction(row["reward"]) + (0 if stop else GAMMA * later)
            bins.setdefault((row["previous"], row["action"]), []).append(y)
        values = {k: sum(group) / len(group) for k, group in bins.items()}
    return [
        [round(float(values[p, a]), 6) if (p, a) in values else None for a in ACTIONS]
        for p in (0, 1)
    ]


def time_row(p, left):
    return [6 if p == 1 else GAMMA * value(1, left - 1), 2, GAMMA * value(p, left - 1)]


def screening(full, short, horizon, extra=None):
    records = (
        ride(["picnic"])
        + ride(["glide", "glide"]) * full
        + ride(["glide"], film=1) * short
    )
    if extra:
        records += extra["frames"]
    tables = [fit(records, False), fit(records, True)]
    paths = []
    for actor in range(3):
        env = factory(horizon, 0)
        obs, _ = env.reset(seed=11)
        commands = []
        for _ in range(4):
            p = obs[0] if horizon else obs
            if actor < 2:
                row = tables[actor][p]
            elif horizon:
                row = time_row(p, obs[1])
            else:
                row = time_row(p, 4)
            pick = max(
                range(len(row)),
                key=lambda i: float("-inf") if row[i] is None else row[i],
            )
            commands.append(ACTIONS[pick])
            obs, _, term, trunc, _ = env.step(pick)
            if term or trunc:
                break
        env.close()
        paths.append(ride(commands, deadline=horizon or None))
    return wire({"tables": tables, "paths": paths})


TAKES = [
    (0, 0, ["glide", "glide"]),
    (0, 1, ["glide"]),
    (1, 0, ["glide"]),
    (0, 2, ["glide", "glide"]),
]
JOBS = [(1, 2, 0), (3, 3, 0), (1, 0, 1)]


def archive():
    tapes = {}
    for c, f in itertools.product(range(4), repeat=2):
        for n in (1, 2, 3):
            for moves in itertools.product(ACTIONS, repeat=n):
                frames = reel(c, f, moves)["frames"]
                key = f"{c}/{f}/" + ",".join(e["action"] for e in frames)
                tapes[key] = frames
    return dict(
        sdk=gym.__version__,
        requested=624,
        tapes=tapes,
        packets={
            f"{c}/{f}": vector_packet(c, f)
            for c, f in itertools.product(range(5), repeat=2)
        },
        shelves={
            f"{u}/{s}/{h}": screening(u, s, h)
            for u, s, h in itertools.product(range(1, 6), range(6), range(4))
        },
    )


def need(test, text):
    if not test:
        raise ValueError(text)


def bounded(x, lo, hi):
    return type(x) is int and lo <= x <= hi


def verify_show(r, job=None, extra=None):
    u, s, h = (r[k] for k in ("full", "short", "horizon"))
    need(bounded(u, 1, 5) and bounded(s, 0, 5) and bounded(h, 0, 3), "Invalid shelf")
    need(job is None or (u, s, h) == job, "Wrong commission settings")
    expected = screening(u, s, h, extra)
    need(
        expected == r["result"]
        and r["prediction"] == [p[0]["action"] for p in expected["paths"]],
        "Policy or ride differs from the native fit",
    )


def verify(j):
    need(j["format"] == "madoromi-film-1", "Unknown journal")
    need(
        all(
            isinstance(j[k], list) and len(j[k]) == n
            for k, n in [("takes", 4), ("cuts", 3), ("shows", 3)]
        ),
        "Incomplete screenings",
    )
    for (c, f, actions), r in zip(TAKES, j["takes"]):
        actual = reel(c, f, actions)
        last = actual["frames"][-1]
        need(
            r == {**actual, "stamps": [last["terminated"], last["truncated"]]},
            "Take or final stamps differ",
        )
    for (c, f, _), r in zip(TAKES[1:], j["cuts"]):
        packet = vector_packet(c, f)
        continuation = not packet["terminated"]
        cloud_reward = ride(["glide", "glide"])[-1]["reward"]
        target = packet["reward"] + (float(GAMMA * cloud_reward) if continuation else 0)
        need(
            r
            == {
                "contract": c,
                "film": f,
                "packet": packet,
                "answer": {
                    "source": "final",
                    "continue": continuation,
                    "value": target,
                },
            },
            "Vector endpoint or TD target differs",
        )
    for job, r in zip(JOBS, j["shows"]):
        verify_show(r, job)
    custom = j.get("studio")
    if custom is not None:
        r = custom["clip"]
        moves = r["actions"]
        c, f = r["contract"], r["film"]
        need(
            bounded(c, 0, 0)
            and bounded(f, 0, 4)
            and isinstance(moves, list)
            and 1 <= len(moves) <= 8
            and all(x in ACTIONS for x in moves),
            "Invalid student film",
        )
        actual = reel(c, f, moves)
        last = actual["frames"][-1]
        need(
            r == actual
            and len(actual["frames"]) == len(moves)
            and (last["terminated"] or last["truncated"]),
            "Unfinished or altered original film",
        )
        verify_show(custom["show"], extra=actual)
    print(
        "Replayed four rides, three same-step vector resets and three trained-policy screenings."
    )
    if custom is not None:
        print(
            "Re-fitted both couriers on the original student film and verified all three dispatch paths."
        )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    g = parser.add_mutually_exclusive_group(required=True)
    g.add_argument("--archive", type=Path)
    g.add_argument("--journal", type=Path)
    args = parser.parse_args()
    if args.journal:
        verify(json.loads(args.journal.read_text()))
    else:
        data = archive()
        args.archive.write_text(
            json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"
        )
        print(
            f"Captured {data['requested']} requested runs, {len(data['tapes'])} distinct films, {len(data['packets'])} vector resets, {len(data['shelves'])} fitted shelves."
        )


if __name__ == "__main__":
    main()
