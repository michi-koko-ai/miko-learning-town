"""Exercise the mill on two local Ray nodes. Install ray[default]==2.49.2."""

import json
import os
import tempfile
from unittest.mock import patch

import ray
from ray.cluster_utils import Cluster
from ray.util.placement_group import placement_group, remove_placement_group
from ray.util.scheduling_strategies import PlacementGroupSchedulingStrategy


@ray.remote(num_cpus=0)
def stamp():
    return ray.get_runtime_context().get_node_id()


def run():
    with (
        tempfile.TemporaryDirectory(prefix="mill-", dir="/tmp") as logdir,
        patch.dict(os.environ, {"RAY_TMPDIR": logdir, "RAY_USAGE_STATS_ENABLED": "0"}),
    ):
        cluster = Cluster()
        try:
            node_args = dict(
                node_ip_address="127.0.0.1",
                num_cpus=1,
                object_store_memory=80 * 1024**2,
            )
            cluster.add_node(
                **node_args,
                include_dashboard=False,
                resources={"wheel": 4, "rack": 4, "east": 1},
            )
            cluster.add_node(**node_args, resources={"wheel": 1, "rack": 4, "west": 1})
            cluster.wait_for_nodes()
            ray.init(address=cluster.address, log_to_driver=False)
            names = {
                node["NodeID"]: ("East" if "east" in node["Resources"] else "West")
                for node in ray.nodes()
                if node["Alive"]
            }
            assert sorted(names.values()) == ["East", "West"]
            drying = placement_group([{"rack": 3, "east": 1}])
            ray.get(drying.ready(), timeout=30)
            bundle = [{"wheel": 3, "rack": 3}, {"wheel": 1, "rack": 1}]
            order = placement_group(bundle, strategy="STRICT_SPREAD")
            ready = order.ready()
            try:
                ray.get(ready, timeout=1)
            except ray.exceptions.GetTimeoutError:
                pass
            else:
                raise AssertionError("The large sheet has no node that can hold it")
            # Use every free wheel and rack. This succeeds only if no piece of
            # the waiting pair tied up either node.
            probe = placement_group(
                [{"wheel": 4, "rack": 1}, {"wheel": 1, "rack": 4}],
                strategy="STRICT_SPREAD",
            )
            ray.get(probe.ready(), timeout=30)
            remove_placement_group(probe)
            remove_placement_group(drying)
            ray.get(ready, timeout=45)
            # The reservation is ready before either worker is submitted.
            # Collect the proof first, then submit the crane worker.
            rooms = [None, None]
            for i in (1, 0):
                ref = stamp.options(
                    resources=bundle[i],
                    scheduling_strategy=PlacementGroupSchedulingStrategy(
                        placement_group=order, placement_group_bundle_index=i
                    ),
                ).remote()
                rooms[i] = names[ray.get(ref, timeout=30)]
            assert rooms == ["East", "West"]
            remove_placement_group(order)
            return {
                "ray": ray.__version__,
                "before": {"East": [4, 1], "West": [1, 4]},
                "request": [[3, 3], [1, 1]],
                "initiallyPending": True,
                "allFreeSlotsProbed": True,
                "releasedEastRacks": 3,
                "workerReceipts": rooms,
                "receiptOrder": ["Seal proof", "Crane print"],
            }
        finally:
            ray.shutdown()
            cluster.shutdown()


if __name__ == "__main__":
    print(json.dumps(run(), indent=2))
