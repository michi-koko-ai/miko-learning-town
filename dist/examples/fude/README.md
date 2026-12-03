# Fude Festival Print House

Koko has an open invitation and a saved invitation at the same path. The editor and the filing cabinet can send the parade to different meeting places.

## Run the game rules

With Node.js, run `node check-floor.mjs` to exercise five guests. The game, its answer checker and its five invitation fixtures use no model service.

## Reproduce the two SDK recordings

Run the following commands in this folder with Node.js and npm. The package versions are pinned in package.json and package-lock.json.

```sh
npm ci --ignore-scripts
node record-editor.mjs > reproduced-editor.json
node record-pi.mjs > reproduced-pi.json
cmp editor-runs.json reproduced-editor.json
cmp pi-runs.json reproduced-pi.json
```

The ACP recorder connects a small client and a scripted agent through the official JavaScript implementation of the v1 protocol. It creates a temporary invitation on disk and supplies a separate in-memory editor buffer. The two recordings use fictitious festival invitations. The Pi recorder calls the real Pi read tool with its default operations and with a classroom buffer reader. Neither recorder launches a full code editor. Read operations are selected by the program, with no live language model in either experiment.

ACP's client file reader exposes content subject to the client's capabilities. It has no promise that a user will leave a buffer unchanged after an observation. The classroom marks a slip old if the meeting place has changed when the press stamps it.

[ACP v1 file system](https://agentclientprotocol.com/protocol/v1/file-system) · [TypeScript SDK](https://github.com/agentclientprotocol/typescript-sdk/tree/6b84c6da9430a1e4aba9c87c0b45f8b43a6aea9a) · [Pi coding agent](https://github.com/earendil-works/pi/blob/6f29450e1339b37582796775749de3957936cd8d/packages/coding-agent/src/core/tools/read.ts).

The ACP recorder captures each JSON-RPC object at the two in-memory transport streams. The 44 objects keep their actual order, direction, method, ID and content. The recorder displays temporary filesystem paths as /festival and /festival/parade.txt. These are classroom sessions over object streams. A local disk read has no corresponding client file request. The editor and agent each assign their own outgoing request IDs.
