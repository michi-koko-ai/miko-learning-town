export function startObservatory() {
  const root = document.getElementById("capture"),
    load = document.getElementById("load");
  load.onclick = async () => {
    load.disabled = true;
    load.textContent = "Opening the recorded layer…";
    let data;
    try {
      const reply = await fetch("examples/suimon/heads.json");
      if (!reply.ok) throw Error("Recording unavailable");
      data = await reply.json();
    } catch {
      load.disabled = false;
      load.textContent = "Retry the recording";
      return;
    }
    root.innerHTML =
      "<div class='pickers'></div><p class='readout' id='kv'></p><h3>Share of each stored token</h3><div class='meters' id='weights'></div><p id='interpretation' role='status'></p><h3>Earn the keeper’s lens</h3><p>In a fresh 8-token run, this layer still has one KV head of width 256 and two bytes per value. How many bytes store all active keys and values? Which positions can token 7 read?</p><label>Active KV bytes <input id='prediction' inputmode='numeric' type='text' size='8'></label> <label>Available positions <select id='range'><option value=''>Choose…</option><option>1–2</option><option>1–7</option><option>1–8</option></select></label> <button id='verify'>Test my prediction</button><p id='lens' role='status'></p>";
    const select = (name, id) => {
      const label = document.createElement("label");
      label.textContent = name;
      const s = document.createElement("select");
      s.id = id;
      label.append(s);
      root.querySelector(".pickers").append(label);
      return s;
    };
    const prompt = select("Recorded prompt", "prompt"),
      step = select("Query position", "position"),
      head = select("Query head", "head");
    data.records.forEach((r, i) => prompt.add(new Option(r.prompt, String(i))));
    function draw() {
      const r = data.records[Number(prompt.value)],
        p = Number(step.value),
        h = Number(head.value),
        weights = r.weights[h][p];
      const holder = root.querySelector("#weights");
      holder.replaceChildren();
      weights.forEach((w, i) => {
        const label = document.createElement("span"),
          track = document.createElement("div"),
          bar = document.createElement("div"),
          n = document.createElement("span");
        label.textContent = i + 1 + " " + r.tokens[i];
        track.className = "track";
        bar.className = "bar";
        bar.style.width = w * 100 + "%";
        track.append(bar);
        n.textContent = (w * 100).toFixed(2) + "%";
        holder.append(label, track, n);
      });
      const max = weights.indexOf(Math.max(...weights)),
        e = r.maxAbsError;
      root.querySelector("#kv").textContent =
        r.qShape[2] +
        " tokens · " +
        r.qShape[1] +
        " query heads · " +
        r.kvShape[1] +
        " KV head · " +
        r.kvBytes.toLocaleString("en-US") +
        " active K/V bytes. Four literal copies use " +
        r.tiledKvBytes.toLocaleString("en-US") +
        " bytes. Largest output difference between those two layouts in this recording: " +
        e.repeat +
        ".";
      root.querySelector("#interpretation").textContent =
        "Head " +
        (h + 1) +
        " at token " +
        (p + 1) +
        " gives its largest share to position " +
        (max + 1) +
        " (" +
        r.tokens[max] +
        "). Native first output channel: " +
        r.firstOutputChannel[h][p] +
        ". For the last two tokens, placing the mask at the start instead of the end changed a native output component by up to " +
        e.misalignedSuffix +
        ".";
    }
    function setPrompt() {
      const r = data.records[Number(prompt.value)];
      step.replaceChildren();
      head.replaceChildren();
      r.tokens.forEach((t, i) =>
        step.add(new Option(i + 1 + " · " + t, String(i))),
      );
      r.weights.forEach((_, i) =>
        head.add(new Option("Head " + (i + 1), String(i))),
      );
      step.value = String(r.tokens.length - 1);
      draw();
    }
    const lens = root.querySelector("#lens");
    try {
      if (localStorage.getItem("miko.suimon.lens") === "true")
        lens.textContent = "Keeper’s lens earned.";
    } catch {}
    root.querySelector("#verify").onclick = () => {
      if (
        Number(root.querySelector("#prediction").value.replaceAll(",", "")) !==
        8192
      ) {
        lens.textContent =
          "Count both K and V. Multiply 2 × 8 positions × 1 head × 256 channels × 2 bytes.";
        return;
      }
      if (root.querySelector("#range").value !== "1–7") {
        lens.textContent =
          "Position 7 reads all earlier positions and itself. The eighth token is still in its future.";
        return;
      }
      lens.textContent =
        "Keeper’s lens earned. The new run needs 8,192 active K/V bytes and token 7 can use positions 1–7.";
      try {
        localStorage.setItem("miko.suimon.lens", "true");
      } catch {}
    };
    prompt.onchange = setPrompt;
    step.onchange = head.onchange = draw;
    setPrompt();
    prompt.focus({ preventScroll: true });
  };
}
