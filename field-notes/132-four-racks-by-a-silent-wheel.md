# Four racks by a silent wheel

Koko has another seal to stamp. Four drying spaces sit empty, yet the wheel stays still. Pull the cord yourself, then point to the resource that Koko needs. [Walk to Mizuwa Paper Mill](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/mizuwa.html%23mill).

## One job already has an owner. Why does it wait?

A document agent can ask one helper to search an index and another to verify a result. The model proposes the work. The harness checks the tool and queues the request. The runtime must still find space to run it. The mill makes that last decision visible. Its wheel slots represent logical CPU and its drying racks represent memory. Michi’s paper job requests 1 CPU and 4 GB. Koko’s stamp uses 3 CPU and 1 GB. Ray uses logical resource declarations for admission. Physical usage needs separate measurement. [Ray’s resource guide](https://docs.ray.io/en/latest/ray-core/scheduling/resources.html).

## Give the next bell to the smaller share

The morning mill has 9 CPU and 18 GB. With one job running, Michi holds 1/9 of the CPU and 4/18 of the memory. Her larger fraction is 4/18. That is her dominant share. Koko’s first job gives him a dominant share of 3/9 on CPU. The next bell goes to Michi because 4/18 is less than 3/9. Start Koko first on ties and the five bells go to Koko, Michi, Michi, Koko and Michi. Compare this sequence with Table 1 of Ghodsi and colleagues’ original paper. [Paper and conference talk](https://www.usenix.org/conference/nsdi11/dominant-resource-fairness-fair-allocation-multiple-resource-types) · [Berkeley’s advanced operating systems lecture](https://people.eecs.berkeley.edu/~kubitron/courses/cs194-24-S14/Lectures/lec18-DRF-TwoLevel.pdf).

At closing time Michi has three sheets and Koko has two stamps. Michi uses 12/18 of memory. Koko uses 6/9 of CPU. Their largest shares are equal. All nine CPU slots are busy. The four remaining GB cannot run either cat’s next job by themselves.

## Replay the same four bells

In the rainy shift both capacities are 12. A sheet uses (1 CPU, 6 GB) and a stamp uses (2 CPU, 1 GB). The first three starts are Koko, Michi and Koko under both rules. Michi now holds 6/12 of memory, while Koko holds 4/12 of CPU. The share rule starts Koko again. Strict alternating turns offers the fourth bell to Michi, whose sheet needs six GB while only four are free. The replay pauses on that offer. This is an explicit policy choice. A dispatcher that searches other ready jobs could backfill the opening. The shift compares four dispatch opportunities with no task completions.

## Why do two benches with five free racks fail to print?

East has (4 CPU, 1 GB) free and West has (1 CPU, 4 GB). Kappa needs a crane print costing (3, 3) and a seal proof costing (1, 1). Each ticket must fit on one bench. The pair uses different benches. Totals of (5, 5) look ample, but East lacks two GB for the crane and West lacks two CPU. Both workers wait. The test trays can still borrow every free unit together.

Carry off three dry sheets at East and try again. The whole pair now fits. You can submit the seal proof first and collect its West receipt before dispatching the crane at East. The reservation is atomic. Workers return separately. Release the group after both finish to return its slots. Reverse the benches in the moonrise order to see if the rule travels. The decision about which customer deserves the next turn and the check that its bundle fits on an actual node are two distinct scheduling decisions. [Ray placement groups and strict spreading](https://docs.ray.io/en/latest/ray-core/scheduling/placement-group.html).

## Write the festival charter

The final commission asks for four sheets and one stamp in five bells. Each sheet uses (1, 4) and the stamp uses (3, 1), so the order needs 7 CPU and 17 GB. The initial mill has 9 CPU and 16 GB. Spend the voucher on two more GB. Weighting changes the next admission by dividing the dominant share by the worker’s weight. With weight three for Michi and one for Koko, the first four starts are Koko, Michi, Michi and Michi. On the final bell Michi’s adjusted share is (12/18) ÷ 3 = 2/9. Koko’s is 3/9. Michi gets the fourth sheet. Try the same priority preference with the CPU voucher. The final sheet still needs another GB. The six possible charters let you vary the preference and the declared capacity independently. [Weighted DRF, section 4.3](https://www.usenix.org/legacy/events/nsdi11/tech/full_papers/Ghodsi.pdf).

## Run the workers

The downloadable experiment launches two local Ray nodes. It names its logical resources wheel and rack so the example runs on a laptop. One temporary reservation holds three East racks. The crane pair stays pending, another pair borrows all currently free slots, and releasing the reservations lets the crane and proof workers return their actual node names. The receipt contains those names and the version used. To repeat it, install `ray[default]==2.49.2` in a Python 3.11 environment and run `python mizuwa_ray.py`. The browser models the mill without starting Ray. Anyscale’s engineering account shows the additional coordination work involved in placing much larger groups. [Runnable Ray example](https://michi-koko-ai.github.io/miko-learning-town/examples/mizuwa_ray.py) · [Two-node receipt](https://michi-koko-ai.github.io/miko-learning-town/mizuwa-native.json) · [Scaling Ray’s scheduler](https://www.anyscale.com/blog/how-we-scaled-ray-from-batch-inference-to-10000-node-training-clusters).
