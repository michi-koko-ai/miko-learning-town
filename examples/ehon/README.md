# Ehon Picture Library workshop

The five PNG files are the actual pages on Koko’s desk. The model receives the images and the plain questions in `shelf.json`. The page, row and column labels in that file supply the answer key after ranking.

Use Python 3.12 in a virtual environment, install `python -m pip install -r requirements.txt`, then run `python measure.py replay.json`. The first run downloads the pinned public ColModernVBERT base and adapter. With the model already cached, set `HF_HUB_OFFLINE=1` to repeat the CPU experiment offline. The game itself runs from the saved scores without downloading model weights.

For each question, Sentence Transformers computes MaxSim over the five pages. An explicit matrix multiplication and an in-memory Qdrant multi-vector index verify every score within 0.0001 and verify the ranking. The program also calculates the cosine similarity between mean vectors from the same model. Scores may vary slightly across platforms.

Compare the current Moon Tower sheet with the withdrawn one. Both list Fox and Crane, but their gate assignments differ. For the Heron request, the first-ranked sheet is the right place to look, and its three rows establish that Heron has no printed entry. The player supplies the final cell citation or a scoped absence report.

The authors’ Sentence Transformers model includes the trained output projection as a separate dense module. On the pinned weights, the dense module’s weight matrix equals the base projection plus the trained adapter update. Its 128 output dimensions are used in every score. [Model card](https://huggingface.co/ModernVBERT/colmodernvbert) · [Multi-Vector Image Retrieval course](https://www.deeplearning.ai/courses/multi-vector-image-retrieval).
