# The cat sign in three scraps

Michi had enough indigo cloth for two pieces. Her order said koikoko. Seven letters would spill off the tail of the carp streamer. Could a loom remember a whole seam and give it one number? [Play Koinobori Token Tailor](https://michi-koko-ai.github.io/miko-learning-town/koinobori.html#loom).

## Count the neighboring pieces

Three training flags read koi, two read koko, and one reads ko. The neighboring pair k and o appears eight times. Michi gives ko ID 256 after the 256 single-byte IDs in this teaching loom. Counting again makes koi the next token and koko the third. The loom now spells a new name, koikoko, with IDs 257 and 258. Training chose the rules. Encoding applied the frozen rules to a new word. Sennrich and colleagues used subword segmentation to help translation models handle rare words. This miniature byte-level exercise uses its own festival corpus. [Hugging Face’s worked BPE lesson](https://huggingface.co/learn/llm-course/en/chapter6/5) · [Sennrich, Haddow and Birch, ACL 2016](https://aclanthology.org/P16-1162/).

## Mend the ink spirit’s sign

The sign 猫 means cat. It has one Unicode code point and the UTF-8 bytes E7 8C AB. With cl100k_base the three bytes have token IDs 163, 234 and 104. With o200k_base one token, ID 48091, holds all three bytes. The original bytes reconstruct the sign in both cases. Decoding each loose byte as if it were a complete character can damage the text. Compare a carp streamer emoji or the same English word with a leading space. [OpenAI’s tiktoken implementation](https://github.com/openai/tiktoken) · [Stanford CS336 overview and tokenization lecture](https://www.youtube.com/watch?v=SQ3fZ1sAqXI).

## Pay the bridge toll

Koko asks whether the cat bread is available. The stock tool returns one bun and slip 猫-7. The gold boat must keep the original Japanese wording. Removing yesterday’s carp note leaves 74 input tokens under o200k_base. The eight reserved for the reply bring the load to 82 of 84. The same full envelope takes 89 input tokens with cl100k_base. A compact slip keeps the count, the source ID, and its matching call c7 in 76 input tokens. That leaves exactly eight spaces. A short reply from call c9 fails the evidence check even when it fits.

## The night post’s borrowed loom

The gold loom files 猫 under token 48091. An indigo clerk can read that number, but the bytes in its drawer spell Levels. A second envelope includes gold ID 128194, which has no indigo drawer. The two failures feel different at the desk. The fix for both is to decode with the source vocabulary, preserve the original text, then encode it with the receiving vocabulary. Try both deliveries after earning the Golden Carp Pennant.

## Try another sign

The native lab accepts your own text. It returns each real token ID and its exact bytes. The browser runs the merges locally with the native pre-token boundaries and all applicable ranks for the festival’s lines. The boat count covers the literal classroom JSON. Production chat requests can include additional framing and tool schemas. [Download the Python lab](https://michi-koko-ai.github.io/miko-learning-town/examples/koinobori_tailor.py) · [Explore the context and memory unit](https://michi-koko-ai.github.io/miko-learning-town/school.html#unit/route-05).
