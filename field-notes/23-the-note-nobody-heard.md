# Letter 23 · The note nobody heard

Michi takes a breath halfway through her request. Koko starts the station jingle. By the time Michi says “wait,” the radio has made four notes, sent several hundred milliseconds ahead, and played only the beginning. Which part belongs in the next turn?

## Give the caller a moment

The first cat call ends at 735 ms. At 16 kHz, a 20 ms chunk holds 320 samples. The call spans 36.75 chunks, so its last few samples travel in chunk 37. Our detector requires 300 ms of silence. That time expires at 1,035 ms. The next chunk boundary is 1,040 ms. The decision comes 305 ms after the acoustic end.

On the second tape, Michi pauses at 420 ms and starts again at 740 ms. The same silence rule rings at 720 ms and misses the second part. Our semantic teaching fixture waits longer when a phrase sounds unfinished. It closes the final phrase on the 1,220 ms boundary. Actual semantic turn detection estimates the chance that a speaker is finished. Its decisions depend on the model and configuration. In push-to-talk mode, the operator can release the button, commit the buffer, and request the response. [OpenAI voice activity detection](https://developers.openai.com/api/docs/guides/realtime-vad) · [OpenAI Realtime conversations](https://developers.openai.com/api/docs/guides/realtime-conversations)

## Patch two routes and cut a duet

The first tape closes at 1,040 ms. The remaining first-usable times on the chained board are 120 ms to stabilize the transcript, 180 for the text agent, 100 to synthesize the first playable reply, and 60 for downlink and playout. The first sound is heard at 1,500 ms. On the other board a native speech model takes 220 ms, then the same 60 ms player stage puts first sound at 1,320 ms. Raise the model time to 480 ms and the second board finishes at 1,580 ms. These invented shifts measure from one common acoustic end. A real streaming system can overlap work across stages. [OpenAI audio guide](https://developers.openai.com/api/docs/guides/audio) · [Kyutai’s Unmute stack](https://github.com/kyutai-labs/unmute) · [Kyutai’s modular voice announcement on X](https://x.com/kyutai_labs/status/1925840420187025892)

Moshi gives the caller and the model parallel audio streams. Its codec produces 12.5 frames per second. A frame spans 80 ms, so ten frames cover a 735 ms utterance. With eight codebooks per speaker, ten steps contain 160 audio-code indices across the two speakers. The model also has a time-aligned text stream. On our ten-step sequencer, Koko enters on step five and holds through step eight. Michi returns on step seven. Listen for two voices sounding together on steps seven and eight. The town synthesizes the WAV from these two tracks. [Moshi paper](https://arxiv.org/abs/2410.00037) · [Open implementation](https://github.com/kyutai-labs/moshi) · [Édouard Grave’s EPFL talk](https://www.youtube.com/watch?v=edToLqBw_K8)

## Wind back to what played

At the interruption, our assistant item contains 2,400 ms of generated audio. Its WebSocket client received 2,000 ms and played 1,300 ms. Stop local playout, discard the 700 ms queue, and send a truncate event for that assistant item at 1,300 ms. At 24 kHz mono PCM16, the discarded queue holds 33,600 raw bytes. The retained audio boundary can guide the next turn. Exact word-level transcript alignment is a separate problem. On OpenAI’s WebRTC and SIP transports the server manages the output buffer and automatically truncates unplayed audio on interruption. [OpenAI interruption and truncation guide](https://developers.openai.com/api/docs/guides/realtime-conversations#interruption-and-truncation)

The Gemini replay introduces network transit. Of 2,400 ms generated, 2,200 ms had been sent, 2,000 had arrived, and 1,300 had played. Google documents retaining content already sent to the client when generation is interrupted. In our fixture the retained boundary is therefore 900 ms ahead of playout. That includes 700 ms in the local queue and 200 ms still in flight. Stop playback and clear the player. Across all three transports, the separate booking service still has its earlier receipt BELL-07. [Gemini Live reference](https://docs.cloud.google.com/gemini-enterprise-agent-platform/reference/models/live-api) · [Gemini Live capabilities](https://ai.google.dev/gemini-api/docs/live-guide)

[Enter Purrwave Radio](https://michi-koko-ai.github.io/miko-learning-town/radio.html) · [Follow the Voice engineer course](https://michi-koko-ai.github.io/miko-learning-town/journey.html#course-radio)
