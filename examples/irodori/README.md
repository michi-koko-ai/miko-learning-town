# Irodori Card Press workshop

Reproduce the two-stage search for five timetable questions. The kit includes the ten query and page arrays in `pages.npz`, the printed rows in `shelf.json`, Ehon’s independently verified exact scores in `rankings.json` and this experiment’s results in `study.json`. Use Python 3.12. Install `python -m pip install -r requirements.txt`, then run `python run_press.py . pages.npz replay.json`. Once the packages are installed, this run works offline. The vectors are original outputs of the pinned public ColModernVBERT model applied to the town’s five scans.

The program computes 25 exact reference scores. For each of the two printing recipes it builds a Qdrant in-memory collection with one fixed-width card vector and the original multi-vector page representation per page. Five questions each run with five prefetch capacities. All 50 Qdrant winners and scores are checked against direct array calculations. Each recorded move also counts the exact query-to-page vector pairs. Floating-point values can differ slightly between platforms.

To regenerate the input arrays, unpack the [Ehon workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/ehon-workshop.zip) in a separate directory. Install its requirements in a separate Python environment. Run `python encode_pages.py PATH_TO_EHON regenerated.npz` using that environment, then use the new file with the Irodori program. The first encoder run downloads the pinned public model. A previously populated cache works with `HF_HUB_OFFLINE=1`.

Run `node check-night.mjs` in the unpacked kit to verify the evening desk’s policies. Its reader uses explicit guest details, station headings and the named row. The answer key grades the resulting citations. A production assistant must also obtain those request details from the guest.

[MUVERA paper](https://arxiv.org/abs/2405.19504) · [FastEmbed implementation](https://qdrant.tech/documentation/fastembed/fastembed-postprocessing/) · [Qdrant prefetch](https://qdrant.tech/documentation/search/hybrid-queries/).
