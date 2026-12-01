# Two tickets at the same stop

Koko asks for Green Tea House. Michi opens the catbus door at Red Bakery and Koko steps out. The door worked perfectly. The passenger is still four columns from the tea house and a stone wall blocks the direct road. Can you give the harness a better rule for ending the trip? [Walk to Nekomata Catbus Depot](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/nekomata.html%23platform).

## First, read one dashboard light

In Gymnasium’s Taxi-v4 environment, the observation records the vehicle location, passenger location and destination. The passenger can also be aboard. An action mask gives six bits in the order South, North, East, West, Board, Alight. At the opening platform Michi is one square east of Koko. Board reads 0. Drive west and it becomes 1. Ring the bell to board her and inspect the next observation. A harness can do the same kind of check before invoking a tool. [Official environment](https://gymnasium.farama.org/environments/toy_text/taxi/) · [Farama’s action masking tutorial](https://gymnasium.farama.org/tutorials/training_agents/action_masking_taxi/).

## Give two passengers the same light

1. Put the bus at Red Bakery and Koko aboard. Make one ticket for Red Bakery and another for Green Tea House. Both dashboards read 1, 0, 1, 0, 0, 1.
2. Open the door on the red ticket. The passenger arrives, the episode ends and the action earns +20.
3. Repeat on the green ticket. The passenger is now waiting at Red Bakery. The action earns −1 and the episode stays open.
4. Wire the harness to compare the stop with the ticket before unloading. Test it at Blue Pier with fresh Blue and Yellow tickets. One passenger gets off and the other stays on board.

On a support team, a booking tool might accept an appointment on Tuesday. If the guest requested Thursday, success means obtaining the correct appointment and checking its receipt.

## Take the long way to arrive sooner

Just east of Red Bakery, the green stop is to the east, but the road between columns two and three is blocked on the first two rows. A shortest route with Koko already aboard goes south, south, east, north, north, east, east, then Alight. Watch a driver that checks the local mask and still loops. The full-map planner works backward from completed deliveries and picks an action that lowers the remaining distance. [Race the drivers](https://michi-koko-ai.github.io/miko-learning-town/nekomata.html#inspector).

## Set the night timetable

The depot tests all 300 states the simulator can start in with its default deterministic streets. Each order counts once. With an 18-turn ceiling the direct driver completes 52, the nearest-open-road driver completes 152, and the full-map planner completes 300. With 17 turns even the planner completes only 292. Inspect one of the eight missed routes before promising the inspector that the timetable covers everyone. The planner has access to the entire transition map. These results describe the three rules, the tie order, and the town used in this lesson.

Run the downloadable Python lab with uv run nekomata_depot.py. Gymnasium 1.4.0 executes all 3,000 state-action pairs. The lab compares them with the exported transitions and computes the shortest paths and twelve evaluation results. The browser uses the same street data to run the orders again. [Download the lab](https://michi-koko-ai.github.io/miko-learning-town/examples/nekomata_depot.py) · [Inspect the data](https://michi-koko-ai.github.io/miko-learning-town/examples/nekomata-streets.json).

## From the depot to a learning agent

1. Train a table-based driver in the Hugging Face Taxi-v3 assignment. Compare what it learns from rewards with what the depot planner needs to know about the streets. The released town uses Taxi-v4. [Hugging Face Deep RL Course](https://huggingface.co/learn/deep-rl-course/en/unit2/hands-on).
2. Study how invalid-action masking changes the action distribution during policy-gradient training. Our nearest-open-road driver uses a fixed rule, making it a small setting for observing which choices the mask leaves available. [Huang and Ontañón’s paper](https://arxiv.org/abs/2006.14171).
3. In SayCan, language scores help judge which skills fit a request, while learned values estimate which skills a robot can execute in its surroundings. Compare that uncertain feasibility estimate with the bus simulator’s exact six lights. [CoRL paper](https://proceedings.mlr.press/v205/ichter23a.html) · [Google Research engineering post](https://research.google/blog/towards-helpful-robots-grounding-language-in-robotic-affordances/) · [Author’s project announcement](https://x.com/hausman_k/status/1511152160695730181).
4. Watch Brian Ichter’s seminar and pick one task from the robot demonstrations. Sketch what the agent can observe, what it can try, and the evidence that the task succeeded. [Stanford Seminar](https://www.youtube.com/watch?v=wnPNRh-jtZM) · [Authors’ demonstrations](https://say-can.github.io/).
