# Yume Night Station workshop

Run `node audit.mjs` with Node 20 or newer. The exercise covers all 171 combinations of board and dispatch methods for the requested platforms across three shifts. It also checks unnecessary work, stale slips and malformed receipts. Open `station.json` to change an arrival problem. A note depends on the departure and the travel times up to its own stop.

## Replay the reader

Create a virtual environment with Python 3.12 and install the packages listed in `requirements.txt`. Run `python reader.py ./weights reproduced.json`. The first run downloads the pinned tokenizer and quantized ONNX weights into the chosen cache. The script verifies both SHA-256 hashes and runs inference locally. Compare the output with `readings.json`. The public browser game uses the recorded selections and requires no downloads from model providers.

Try Hana’s Moon Pier question in the clock moth shift. The raw passage gives durations. The overnight passage explicitly names an old arrival. The corrected passage names the current one. What can an extractive reader return when the desired number does not occur in its input?

## Sources

- [Original sleep-time compute paper](https://arxiv.org/abs/2504.13171)
- [Authors’ benchmark and implementation](https://github.com/letta-ai/sleep-time-compute)
- [DistilBERT SQuAD reader](https://huggingface.co/distilbert/distilbert-base-cased-distilled-squad)
- [Pinned ONNX conversion](https://huggingface.co/Xenova/distilbert-base-cased-distilled-squad/tree/bdbb0a5e9c617c3c7ea9f3cbaf2be3ad871bcd7d)
