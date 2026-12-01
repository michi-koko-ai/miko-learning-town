// This reader implements the three JSON Schema keywords used by the town's ticket stencils.
// The downloadable Python lab independently checks the same tickets with Draft202012Validator.
export function inspectTicket(schema, ticket) {
  for (const key of schema.required) {
    if (!Object.hasOwn(ticket, key))
      return {
        ok: false,
        reason: "The slip is missing the required field “" + key + "”.",
      };
  }
  for (const [key, value] of Object.entries(ticket)) {
    const field = schema.properties[key];
    if (!field && schema.additionalProperties === false)
      return {
        ok: false,
        reason: "“" + key + "” is an extra field and this stencil is closed.",
      };
    if (field?.enum && !field.enum.includes(value))
      return {
        ok: false,
        reason:
          "The " +
          key +
          " field has “" +
          value +
          "”. This stencil accepts " +
          field.enum.join(" or ") +
          ".",
      };
  }
  return {
    ok: true,
    reason: "Each required field is here and every checked value fits.",
  };
}
export function batchTest(lab, writer, reader) {
  const results = lab.batches[writer].map((row) => ({
    ...row,
    ...inspectTicket(lab.schemas[reader], row.result),
  }));
  return {
    total: results.length,
    passed: results.filter((row) => row.ok).length,
    witness: results.find((row) => !row.ok),
    results,
  };
}
export function auditRollout(lab, steps) {
  let reader = "old",
    writer = "old";
  const ledger = [];
  for (const step of steps) {
    if (step === "reader-desk") reader = "desk";
    else if (step === "writer-desk") writer = "desk";
    else if (step === "reader-required") reader = "required";
    else throw Error("Unknown rollout change");
    ledger.push({
      step,
      writer,
      reader,
      live: batchTest(lab, writer, reader),
      archive: batchTest(lab, "old", reader),
    });
  }
  const broken = ledger.find(
    (row) =>
      row.live.passed !== row.live.total ||
      row.archive.passed !== row.archive.total,
  );
  return {
    ledger,
    broken,
    ready: writer === "desk" && reader === "desk" && !broken,
  };
}
export function runClocks(writer, reader) {
  const archive = { wait: 5 };
  const fresh =
    writer === "tagged" ? { wait: 5, unit: "seconds" } : { wait: 5 };
  const read = (slip) =>
    reader === "minutes" || (reader === "versioned" && !slip.unit)
      ? slip.wait * 60
      : slip.wait;
  const oldSeconds = read(archive),
    newSeconds = read(fresh);
  return {
    archive,
    fresh,
    oldSeconds,
    newSeconds,
    ready: oldSeconds === 300 && newSeconds === 5,
  };
}
