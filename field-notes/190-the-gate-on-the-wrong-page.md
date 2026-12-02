# Letter 190 · The gate on the wrong page

Koko found Fox and Gate 2 on a Moon Tower timetable. Michi turned the paper over. The clerk had withdrawn it on 1 June. On the current sheet, Fox departs from Gate 4. In the picture library, picking up the right-looking paper is only the first move. [Play Ehon Picture Library](https://michi-koko-ai.github.io/miko-learning-town/ehon.html#desk).

## What does an agent have to learn?

A customer might ask a document assistant for the amount on an amended invoice. The assistant needs a way to find the document, then a way to support the amount it reports. Here the tool searches the illustrated files. The retrieval model represents each question and page with many vectors. You play the decision-maker who checks the edition, picks the cell and decides whether the page supports an answer. The harness checks the evidence slip. The runtime saves it for your next library shift. [Hugging Face’s beginner agent course](https://huggingface.co/learn/agents-course/en/unit1/what-are-agents).

1. Ring the bell for the Plum delivery. Open Tea House, follow the Plum row to Pier, and stamp Pier 2.
2. Try the Moon Tower question with the withdrawn edition. Read the printed date, switch to 8 June and check Fox’s platform.
3. Take Heron’s request. The current sheet lists Fox, Crane and Koi. Inspect each name before reporting that Heron has no entry on this sheet.

## What did the visual model find?

ColBERT lets each query vector select its strongest match within a document, then adds the matches. ColPali applies late interaction to images of document pages. Our small workshop uses the authors’ ColModernVBERT model. Each image you touch in the game is the same PNG we supplied to the encoder. [ColBERT paper](https://arxiv.org/abs/2004.12832) · [ColPali paper](https://arxiv.org/abs/2407.01449) · [Authors’ engineering post](https://huggingface.co/blog/manu/colpali) · [ModernVBERT model card](https://huggingface.co/ModernVBERT/colmodernvbert).

We tried five questions against five pages. MaxSim ranked the requested sheet first five times. Averaging the same vectors before scoring ranked it first once. For Fox at Moon Tower, the current sheet scored 22.03128 and the withdrawn sheet 21.97901. The scores help a reader choose where to look. The edition and the printed row establish the answer. Five authored questions measure this fixture only. [Inspect the measurements](https://michi-koko-ai.github.io/miko-learning-town/ehon.html#lens) · [Download the runnable CPU experiment](https://michi-koko-ai.github.io/miko-learning-town/examples/ehon-workshop.zip).

## Continue the study

Calculate the strongest match in each row of the tiny example in Michi’s library. Then implement text and image retrieval in Kacper Łukawski’s course, and follow Jo Kristian Bergum’s talk about indexing PDFs as pictures. Try the same test with two revisions of an invoice. Record whether the right scan was found and whether the right cell was read as two separate outcomes. [DeepLearning.AI and Qdrant course](https://www.deeplearning.ai/courses/multi-vector-image-retrieval) · [Haystack EU talk](https://www.youtube.com/watch?v=lURz8Tf3uQk) · [Vespa walkthrough](https://blog.vespa.ai/the-rise-of-vision-driven-document-retrieval-for-rag/).
