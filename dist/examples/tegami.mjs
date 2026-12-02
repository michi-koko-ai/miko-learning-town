// Three bounded single-turn teaching fixtures. The register and provider seals are local props.
export const slips = {
  K17: { guest: "Michi", text: "Locker 3", error: false },
  S14: { guest: "Sora", text: "Locker 3", error: false },
  M22: { guest: "Koko", text: "Pier 2", error: false },
  R08: { guest: "Yuzu", text: "Tea Shelf", error: false },
  H11: { guest: "Hana", text: "Counter closed; ask the clerk", error: true },
};
export const providers = {
  openai: "OpenAI Responses",
  anthropic: "Anthropic Messages",
  google: "Gemini generateContent",
};
export const field = {
  openai: "input",
  anthropic: "messages",
  google: "contents",
};
export const good = { join: "id", memory: "keep", layout: "native" };
const ids = ["call_peach", "call_ink"];
export function makeRun(
  provider = "openai",
  first = "K17",
  second = "M22",
  arrival = "reverse",
  stream = "early",
) {
  if (
    !Object.hasOwn(providers, provider) ||
    !Object.hasOwn(slips, first) ||
    !Object.hasOwn(slips, second) ||
    first === second ||
    !["reverse", "ordered"].includes(arrival) ||
    !["early", "late", "absent"].includes(stream)
  )
    throw Error("Choose two distinct register slips and a listed mail route.");
  return { provider, first, second, arrival, stream };
}
function validated(run) {
  return makeRun(run.provider, run.first, run.second, run.arrival, run.stream);
}
export function desk(run) {
  validated(run);
  const keys =
    run.provider === "google" ? [run.first] : [run.first, run.second];
  const calls = keys.map((slip, i) => ({
    id: ids[i],
    item: "fc_" + (i ? "ink" : "peach"),
    slip,
    name: "check_locker",
  }));
  const replies = calls.map((c) => ({
    id: c.id,
    text: slips[c.slip].text,
    error: slips[c.slip].error,
  }));
  if (run.arrival === "reverse") replies.reverse();
  return {
    question: "Find the pickup for " + keys.join(" and ") + ".",
    calls,
    replies,
  };
}
// Represent an opaque, pre-issued teaching stamp. No provider authentication is performed.
export const googleStamp = "cG9zdC1maXh0dXJl",
  callStamp = "Y2FsbC1maXh0dXJl",
  reasonItem = {
    type: "reasoning",
    id: "rs_post",
    summary: [],
    encrypted_content: "classroom-post-envelope",
  };
export function chunks(run) {
  return [0, 1, 2].map((i) => ({
    part: "visible-text",
    index: i + 1,
    piece: ["I’ll ", "check ", "the register."][i],
    ...(i === (run.stream === "early" ? 0 : run.stream === "late" ? 1 : -1)
      ? { seal: googleStamp }
      : {}),
  }));
}
export function spool(frames, mode) {
  let stored;
  return frames.map((f) => {
    stored = mode === "keep" ? f.seal || stored : f.seal;
    return stored ?? null;
  });
}
export function bindings(run, join = "id") {
  const { calls, replies } = desk(run);
  return replies.map((r, i) => ({
    source: r.id,
    filed: join === "id" ? r.id : calls[i].id,
  }));
}
export function pack(run, policy = good) {
  const { calls, replies, question } = desk(run);
  if (
    !["id", "position"].includes(policy.join) ||
    !["keep", "overwrite"].includes(policy.memory) ||
    !["native", "text"].includes(policy.layout)
  )
    throw Error("Unknown mail desk switch.");
  const trace = bindings(run, policy.join);
  const pairs = replies.map((r, i) => ({
    ...r,
    to: trace[i].filed,
  }));
  if (policy.layout === "text")
    return [
      { role: "user", content: question },
      { role: "assistant", content: pairs.map((r) => r.text).join(" · ") },
    ];
  if (run.provider === "openai")
    return [
      { role: "user", content: [{ type: "input_text", text: question }] },
      ...(policy.memory === "keep" ? [{ ...reasonItem }] : []),
      ...calls.map((c) => ({
        type: "function_call",
        id: c.item,
        call_id: c.id,
        name: c.name,
        arguments: JSON.stringify({ slip: c.slip }),
      })),
      ...pairs.map((r) => ({
        type: "function_call_output",
        call_id: r.to,
        output: r.text,
      })),
    ];
  if (run.provider === "anthropic")
    return [
      { role: "user", content: question },
      {
        role: "assistant",
        content: calls.map((c) => ({
          type: "tool_use",
          id: c.id,
          name: c.name,
          input: { slip: c.slip },
        })),
      },
      {
        role: "user",
        content: pairs.map((r) => ({
          type: "tool_result",
          tool_use_id: r.to,
          content: r.text,
          is_error: r.error,
        })),
      },
    ];
  const c = calls[0],
    r = pairs[0],
    stamp = spool(chunks(run), policy.memory).at(-1);
  return [
    { role: "user", parts: [{ text: question }] },
    {
      role: "model",
      parts: [
        {
          text: chunks(run)
            .map((f) => f.piece)
            .join(""),
          ...(stamp ? { thoughtSignature: stamp } : {}),
        },
        {
          functionCall: { name: c.name, args: { slip: c.slip } },
          thoughtSignature: callStamp,
        },
      ],
    },
    {
      role: "user",
      parts: [
        {
          functionResponse: {
            name: c.name,
            response: r.error ? { error: r.text } : { output: r.text },
          },
        },
      ],
    },
  ];
}
export function inspect(run, packet, trace) {
  const { calls, replies } = desk(run);
  let shape = false,
    continuity = true,
    returns = [];
  if (run.provider === "openai") {
    const fc = packet.filter((p) => p.type === "function_call"),
      out = packet.filter((p) => p.type === "function_call_output"),
      reason = packet.find((p) => p.type === "reasoning");
    shape =
      fc.length === calls.length &&
      out.length === calls.length &&
      calls.every((c) =>
        fc.some(
          (x) =>
            x.call_id === c.id &&
            x.name === c.name &&
            x.arguments === JSON.stringify({ slip: c.slip }),
        ),
      );
    continuity =
      reason?.id === reasonItem.id &&
      reason?.encrypted_content === reasonItem.encrypted_content &&
      Array.isArray(reason?.summary) &&
      reason.summary.length === 0 &&
      packet.indexOf(reason) < packet.indexOf(fc[0]);
    returns = out.map((r) => ({ id: r.call_id, text: r.output }));
  } else if (run.provider === "anthropic") {
    const uses = packet[1]?.content,
      out = packet[2]?.content;
    shape =
      packet[1]?.role === "assistant" &&
      packet[2]?.role === "user" &&
      Array.isArray(uses) &&
      Array.isArray(out) &&
      uses.length === calls.length &&
      out.length === calls.length &&
      calls.every((c) =>
        uses.some(
          (x) =>
            x.type === "tool_use" &&
            x.id === c.id &&
            x.name === c.name &&
            x.input?.slip === c.slip,
        ),
      ) &&
      out.every((x) => x.type === "tool_result");
    if (Array.isArray(out))
      returns = out.map((r) => ({
        id: r.tool_use_id,
        text: r.content,
        error: r.is_error,
      }));
  } else {
    const textPart = packet[1]?.parts?.[0],
      part = packet[1]?.parts?.[1],
      out = packet[2]?.parts?.[0]?.functionResponse;
    shape =
      packet[1]?.role === "model" &&
      textPart?.text ===
        chunks(run)
          .map((f) => f.piece)
          .join("") &&
      part?.functionCall?.args?.slip === run.first &&
      part.functionCall.name === calls[0].name &&
      packet[2]?.role === "user" &&
      out?.name === calls[0].name;
    continuity =
      (textPart?.thoughtSignature ?? null) ===
        (run.stream === "absent" ? null : googleStamp) &&
      part?.thoughtSignature === callStamp &&
      !packet[2]?.parts?.[0]?.thoughtSignature;
    if (out?.response)
      returns = [
        {
          id: calls[0].id,
          text: out.response.error ?? out.response.output,
          error: Object.hasOwn(out.response, "error"),
        },
      ];
  }
  const mail = calls.map((c) => {
    const matched = returns.filter((r) => r.id === c.id),
      r = matched[0],
      expected = slips[c.slip];
    return {
      slip: c.slip,
      guest: expected.guest,
      expected: expected.text,
      actual: r?.text ?? "No structured reply",
      ok:
        matched.length === 1 &&
        r.text === expected.text &&
        (run.provider === "openai" || r.error === expected.error),
    };
  });
  const matched = mail.every((r) => r.ok);
  // The runtime records which incoming receipt it actually filed. Two equal
  // shelf strings alone cannot certify this association.
  const provenance =
    trace === undefined
      ? null
      : Array.isArray(trace) &&
        trace.length === replies.length &&
        trace.every(
          (t, i) =>
            t?.source === replies[i].id &&
            t.filed === t.source &&
            returns[i]?.id === t.filed,
        );
  return {
    shape: Boolean(shape),
    matched,
    provenance,
    continuity: Boolean(continuity),
    ok: Boolean(shape && matched && continuity && provenance === true),
    mail,
  };
}
export function receipt(run, policy = good) {
  const packet = pack(run, policy),
    trace = bindings(run, policy.join);
  return {
    format: "tegami-1",
    run,
    policy,
    field: field[run.provider],
    packet,
    bindings: trace,
    review: inspect(run, packet, trace),
  };
}
