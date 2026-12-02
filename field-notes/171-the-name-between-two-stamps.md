# The name between two stamps

Koko hung Sora’s tile at the front of the festival list. Michi arrived with a new guest and a copy of the list from breakfast. Her press accepted her stamp. When the paper lifted, Sora’s name was gone. How can a successful tool call still miss the guest’s request? [Play Tsubaki Sign House](https://michi-koko-ai.github.io/miko-learning-town/tsubaki.html#house).

## Begin with the bakery

Koko’s first agent has a goal, a model that proposes a move, a harness that checks and runs it, and a runtime that keeps the case across turns. A tray lookup gives the model a current price. At the sign house, two helpers can write the same record. Even a perfectly accurate read can age between the proposal and the write. Try both stamps and inspect the later read. [Build the bakery agent](https://michi-koko-ai.github.io/miko-learning-town/breakfast-order.html#blueprint).

## Keep the guest Koko just added

Michi’s slip lists Miso and Yuzu. Koko inserts Sora at the front. Sending a JSON Merge Patch containing Michi’s entire old array plus Kuri replaces the guest list. The final notice says Miso, Yuzu, Kuri. Sending JSON Patch’s append operation to `/guests/-` adds Kuri to the list the service has when the call arrives. The notice says Sora, Miso, Yuzu, Kuri. The Kubernetes patch tutorial has a real container-list exercise with the same whole-array replacement behavior. [JSON Merge Patch](https://www.rfc-editor.org/rfc/rfc7396) · [JSON Patch](https://www.rfc-editor.org/rfc/rfc6902) · [Kubernetes patch lesson](https://kubernetes.io/docs/tasks/manage-kubernetes-objects/update-api-object-kubectl-patch/).

Next, the clerk wants to keep a fee field whose amount is explicitly unknown. A null member in a merge patch removes the member. An explicit JSON Patch replacement can set an existing fee to JSON null. Inspect the two notices. The festival gives absence and an unknown fee different meanings. Real applications decide the meaning of their fields. [Merge-patch processing](https://www.rfc-editor.org/rfc/rfc7396#section-2) · [JSON Patch replacement](https://www.rfc-editor.org/rfc/rfc6902#section-4.3).

## Walk Michi to Yuzu’s tile

Take a morning slip. Walk to Yuzu in slot one and use the name test. Sora jumps to the front just before the first call. The press stages the gold ribbon, tests the chosen slot, sees Miso and refuses the patch. Read the notice again. It still has the white ribbon, and Yuzu is now in slot two. Move there and stamp again. Your downloaded journal can replay this whole encounter through the Python service, including the failed request and the final readback. This workshop returns 409 on a failed value test. HTTP PATCH requires the set of changes to be applied atomically. [HTTP PATCH](https://www.rfc-editor.org/rfc/rfc5789#section-2) · [Run the Python workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/tsubaki-sign-house.py).

Change the surprise to a red ribbon and compare checks. The name test can still find Yuzu in her old slot. A strong `If-Match` seal from the morning rejects the write because the board revision changed. The harness can read the current notice and decide again. In the game every reply arrives. In MIT’s key/value lab, a lost reply means even a later version mismatch may leave the first write’s outcome uncertain. An agent needs that distinction when deciding whether to retry. [HTTP If-Match](https://www.rfc-editor.org/rfc/rfc9110#section-13.1.1) · [MIT 6.5840 key/value server lab](https://pdos.csail.mit.edu/6.824/labs/lab-kvsrv1.html) · [Anthropic on designing useful tool responses](https://www.anthropic.com/research/writing-tools-for-agents).

## Carve with a real coding-agent tool

Pi 0.79.3’s text edit tool reads a file and matches the requested old text blocks against that call’s original text. Give it a sign that says Plum. In one call, ask for Plum → Wave and Wave → Bridge. The second old string is absent when the call reads the file and the sign stays Plum. In two calls, the second call can read Wave and leave Bridge on disk. If the second call still expects Plum, the earlier Wave remains. The loft replays the actual file before and after each call. [Pi’s edit implementation](https://github.com/earendil-works/pi/blob/6f29450e1339b37582796775749de3957936cd8d/packages/coding-agent/src/core/tools/edit.ts) · [Run the Pi workshop](https://michi-koko-ai.github.io/miko-learning-town/examples/tsubaki-pi-stamps.mjs).

In the free workshop, arrange three blocks and put tool-call dividers between them. Try Plum → Wave in the first call, then Wave → Bridge and White → Red together in the second. Each edit in the second call can match a separate line in that call’s starting file. Seven of the 24 possible racks produce the requested Bridge gate and red ribbon.

For a real shared-document assistant, Google Docs batchUpdate offers a required revision and a target revision with different collaboration behavior. Choose what should happen if another editor has changed the document since the model last read it. Check the service’s response and the resulting document before telling the user which changes landed. [Google Docs batchUpdate](https://developers.google.com/workspace/docs/api/reference/rest/v1/documents/batchUpdate).
