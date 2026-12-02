# The quilt with no recipe

A moth reverses two stitches on Koko’s Bridge crest. The recipe label is gone. Michi can still use the colors that remain as a clue. At the loom, a memory tool takes the damaged cloth as input and returns a pattern. The harness can then look for an exact stored card and read Koko’s signed order. [Walk to Kogin Star Quilt](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/kogin.html%23shop).

## How the stitches learn a crest

Store a four-by-four cloth using +1 for indigo and −1 for linen. If two squares have the same color on the original, their link favors agreement. Opposite colors give a link that favors disagreement. Sum the products across the stored crests, divide by the number of squares and set self-links to zero. This bipolar teaching model uses symmetric weights. John Hopfield described how a network’s collective dynamics can recover information from a partial cue. [Hopfield’s 1982 paper](https://www.dna.caltech.edu/courses/cs191/paperscs191/Hopfield82.pdf) · [Hopfield networks course lab](https://clclab.github.io/FNCM/Lab3-Hopfield.html).

## Hear one vote

The Bridge band crosses the middle two rows. Only the upper-left and lower-right corners have flipped. Select the upper-left stitch first. Of its fifteen neighbors, fourteen cast a linen vote and one casts an indigo vote. The unnormalized sum is −13. The stitch turns linen. After the second repair the entire cloth matches Bridge. In this one-pattern example the energy moves from −4 to −5.625 to −7.5. The fixed point supplies a candidate. A separate recipe card supplies the name.

## One shuttle or four?

Use row-major order and write indigo as 1. The ribbon loom stores `1100` and starts at `1001`. A simultaneous pull reverses all four squares to `0110`. Pull together again and the starting cloth returns. If you change the second square by itself, the fourth follows and the original `1100` returns. Change the first square first and the third follows to `0011`. Both quiet endings have energy −1.5. Only the first ending has a gallery card. The guarantee that a changed stitch lowers the energy uses a single-site update, symmetric weights, zero self-weights and the loom’s tie rule. [Wiskott’s Hopfield Networks lecture notes](https://www.ini.rub.de/PEOPLE/wiskott/Teaching/ComputationalNeuroscience/PublicWeb/HopfieldNetworks-S1-LectureNotes-PublicWeb.pdf) · [Hopfield’s recorded talks at Princeton](https://pni.princeton.edu/people/john-j-hopfield/videos).

## A stable pattern that nobody stored

Koko’s larger gallery has Bridge, River and Rain. For order K21, the quiet cloth takes the majority color from the three cards at each square. Open the gallery comparison. All three cards differ from the cloth in exactly four squares. The tool returns an unwritten crest. A lookup of the signed order still resolves K21 to Rain with sesame glaze. K31 presents a different failure. The quiet cloth exactly matches River. The old River card says yuzu at revision 2, but K31’s current signed order says ginger at revision 3. Check the label against that order before sending it to the printer. For this three-card gallery, enumerating all 65,536 possible cloths finds 14 fixed points. Only three appear in the gallery. [Read the executable enumeration](https://github.com/michi-koko-ai/miko-learning-town/blob/main/proof/kogin-engine.mjs).

## Test a second retrieval approach

The workshop compares the dynamical memory with a direct search for the gallery card that differs in the fewest squares. A tie in that search asks for another clue. For the three original crests and exactly three reversed squares, the trial enumerates 560 choices of positions per crest. On those 1,680 labeled examples, the first-loose-stitch schedule restores the intended card 1,560 times, reaches a different stored card 54 times and settles on an unwritten cloth 66 times. The closest-card search resolves all 1,680 initial cues to the original. Changing the gallery or the noise changes the comparison. A player can store a fourth crest, paint a cue and repeat the experiment. [Try the quilt workshop](https://michi-koko-ai.github.io/miko-learning-town/kogin.html#shop).

## Take your quilt home

Download your quilt record and the memory tool. Run `node kogin.mjs --replay kogin-quilt.json` to reconstruct the history from your stored patterns, starting cue and schedule. Run `node kogin.mjs --audit 3` to reproduce the three-tear classroom trial with the original gallery. Evaluate both recovery and source verification when using an approximate memory tool in an agent. [Download the runnable reader](https://michi-koko-ai.github.io/miko-learning-town/examples/kogin.mjs).

## From a quilt to attention

Ramsauer and colleagues derive a continuous modern Hopfield update with a connection to attention. Their patterns, energy and update rule differ from the small binary network at this table. Study their derivation after tracing a single classical vote. To investigate why a previously retrieved memory might disappear over time, follow the retention experiment at Asagao Nursery. [Modern Hopfield paper](https://arxiv.org/abs/2008.02217) · [Authors’ illustrated engineering article](https://ml-jku.github.io/hopfield-layers/) · [Walk to Asagao Memory Nursery](https://michi-koko-ai.github.io/miko-learning-town/walk.html#at/asagao.html%23nursery).
