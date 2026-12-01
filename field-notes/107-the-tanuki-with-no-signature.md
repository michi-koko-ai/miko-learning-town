# The tanuki with no signature

“Someone signed for my parcel,” Koko tells Michi. The tanuki at the canal points to two glowing lanterns. Can Koko name who signed? At Hotarubi Guestbook you operate the memory tool in the middle of an agent run. You earn the first firefly by lighting a real ticket and the last by recovering a receipt the tanuki nearly hid. [Walk to Hotarubi Guestbook](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/hotarubi.html%23gate).

## What problem does a filter solve?

Suppose Koko asks a model about a parcel. The model proposes a receipt lookup, the harness runs the tool, and the tool needs to search an exact store. Looking up thousands of absent tickets can waste reads. A Bloom filter cheaply rules out some lookups. The actual signature still comes from the store. RocksDB uses filters to avoid certain file reads when a key cannot be present. [RocksDB engineering guide](https://github.com/meta/rocksdb/wiki/RocksDB-Bloom-Filter).

1. The tool hashes plum three ways. In this twelve-lamp edition it gets positions 1, 4 and 5. Adding the receipt switches all three on. Several receipts can light the same lamp.
2. A new stub hashes to 3, 8 and 9. Positions 3 and 8 are dark. Because every ticket in this edition lit all its marks, this one is absent from the represented set.
3. Another stub hashes to 4, 10 and 10. Both distinct lamps glow. The tool still needs the exact guestbook. In SQLite the plum ticket has Michi’s name and the tanuki’s stub has no row. This last case is a false positive. [Bloom’s original paper](https://doi.org/10.1145/362686.362692) · [University at Buffalo CSE 250 lecture slides](https://cse.buffalo.edu/courses/cse250/2023-fa/slides/lec38-c.pdf).

## Measure the rail before building it

On this workload four visitors have signed receipts and 128 are absent. With twelve bits and three hashes, 51 absent visitors pass the filter. That costs 55 exact reads, including the four real tickets. With 24 bits the same workload costs 13 reads. With 48 bits it costs six. Which is the shortest of these three rails that fits a 15-read budget? The game lets you compare all three. These are counts from this fixed set, and a different mix of keys can change them. The Python script checks every final answer against the guest list. [Run the SQLite experiment](https://michi-koko-ai.github.io/miko-learning-town/examples/hotarubi_guestbook.py) · [Redis Bloom filter guide](https://redis.io/docs/latest/develop/data-types/probabilistic/bloom-filter/).

## Beat the lantern thief

An arriving boat adds a signed row to revision 2 of the guestbook. A dark lamp in revision 1 only tells you about the older set. Koko checks the current exact store while the filter catches up. On the next shift the tanuki removes plum and tries to extinguish its three lamps. Lamp 4 also belongs to matcha. Clearing it would hide Michi’s surviving receipt. Rebuild this small gate from sakura, matcha and koi and probe it again. In a larger system, an obsolete positive can safely cost an extra read when positives are always verified and new insertions are covered. Every negative shortcut depends on the filter covering the set being queried. [Enter the night gate](https://michi-koko-ai.github.io/miko-learning-town/hotarubi.html#night).

## Take it back to an agent

Give the model a tool with an exact ticket identifier. Draw the model, harness, memory tool, optional gate, exact store and returned observation. Try explaining why a positive alone cannot justify “Michi signed.” Then work through a missing filter update and decide whether the assistant can safely say “No one signed.” This technique answers membership questions about keys. Finding memories by meaning calls for a different retrieval mechanism. [Take the memory course](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-05) · [Start with Koko’s first agent](https://michi-koko-ai.github.io/miko-learning-town/walk.html?lesson=tickets).
