(() => {
  const controls = document.getElementById("helper-options"),
    out = document.getElementById("helper-reply");
  let pending,
    generation = 0;
  controls.disabled = false;
  for (const b of controls.querySelectorAll("button"))
    b.onclick = async () => {
      const id = ++generation;
      for (const other of controls.querySelectorAll("button"))
        other.setAttribute("aria-pressed", String(b === other));
      out.textContent = "Opening Koko’s case…";
      try {
        pending ??= Promise.all([
          import("./examples/hajimari/lantern.mjs"),
          fetch("examples/hajimari/captures.json").then((response) => {
            if (!response.ok) throw Error("Case unavailable");
            return response.json();
          }),
        ]).catch((error) => {
          pending = null;
          throw error;
        });
        const [{ compare }, data] = await pending;
        if (generation !== id) return;
        const result = compare(data, b.dataset.way);
        const takeaway = {
          alone: "Without a tray read, this model has no fresh price.",
          workflow:
            "The path is known in advance. One programmed lookup can answer this structured order.",
          agent:
            "The model chose the right tool. Its next sentence changed plum to sesame. Check the final answer against the receipt.",
        };
        out.replaceChildren(
          ...[
            ["Action", result.action],
            ["Evidence", result.evidence],
            ["Reply", result.reply],
            ["What to learn", takeaway[b.dataset.way]],
          ].map(([name, body]) => {
            const row = document.createElement("p"),
              title = document.createElement("strong");
            title.textContent = name + " · ";
            row.append(title, body);
            return row;
          }),
        );
      } catch {
        if (generation === id)
          out.textContent =
            "The case could not load. Choose a helper to try again.";
      }
    };
})();
