const MoonVault = (() => {
  const enc = new TextEncoder();
  function join(...parts) {
    const result = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) {
      result.set(p, at);
      at += p.length;
    }
    return result;
  }
  const hex = (bytes) =>
    Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
  const hash = async (alg, bytes) => hex(await crypto.subtle.digest(alg, bytes));
  const sha = (text) => hash('SHA-256', enc.encode(text));
  async function gitId(type, bytes) {
    return hash('SHA-1', join(enc.encode(type + ' ' + bytes.length + '\0'), bytes));
  }
  async function identify(c, parent) {
    const blob = await gitId('blob', enc.encode(c.source));
    const raw = Uint8Array.from(blob.match(/../g), (x) => parseInt(x, 16));
    const tree = await gitId('tree', join(enc.encode('100644 reader.js\0'), raw));
    const revision = await gitId('commit', enc.encode(c.commitText));
    const sourceSha = await sha(c.source);
    if (
      blob !== c.blob ||
      tree !== c.tree ||
      revision !== c.revision ||
      sourceSha !== c.sourceSha ||
      !c.commitText.startsWith('tree ' + tree + '\nparent ' + parent + '\n')
    )
      throw Error('Candidate source and Git identity disagree.');
    return { revision, sourceSha };
  }
  function execute(c, inputs) {
    const runner = function () {
      self.onmessage = ({ data }) => {
        const start = performance.now();
        try {
          const actual = data.map((x) => {
            const value = recall(x.events, x.guest, x.topic);
            return value === undefined ? { type: 'undefined' } : value;
          });
          self.postMessage({ actual, workerMs: performance.now() - start });
        } catch (e) {
          self.postMessage({ problem: e.message });
        }
      };
    };
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(
        new Blob([c.source, '\n(', runner.toString(), ')();'], { type: 'text/javascript' }),
      );
      let worker, timer;
      const close = () => {
        clearTimeout(timer);
        worker?.terminate();
        URL.revokeObjectURL(url);
      };
      try {
        worker = new Worker(url);
        worker.onmessage = ({ data }) => {
          close();
          if (data.problem) reject(Error(data.problem));
          else resolve(data);
        };
        worker.onerror = (e) => {
          close();
          reject(Error(e.message || 'The test worker failed.'));
        };
        timer = setTimeout(() => {
          close();
          reject(Error('The test worker did not finish in time.'));
        }, 5000);
        worker.postMessage(inputs);
      } catch (e) {
        close();
        reject(e);
      }
    });
  }
  async function test(book, id, suite) {
    const c = book.candidates[id],
      cases = book.suites[suite],
      start = performance.now();
    const identity = await identify(c, book.parent),
      suiteSha = await sha(JSON.stringify(cases));
    if (c.receipts[suite].suiteSha !== suiteSha)
      throw Error('The acceptance cases do not match their recorded digest.');
    const inputs = cases.map(({ events, guest, topic }) => ({ events, guest, topic }));
    const run = await execute(c, inputs);
    const results = cases.map((x, i) => ({
      id: x.id,
      actual: run.actual[i],
      pass: run.actual[i] === x.expected,
    }));
    return {
      ...identity,
      id,
      suite,
      suiteSha,
      results,
      wallMs: performance.now() - start,
      workerMs: run.workerMs,
    };
  }
  const full = (r) => !!r && r.results.every((x) => x.pass);
  function proposal(id, signal) {
    const [scope, erase, order] = id.split('-');
    const edits = {
      scope: ['shelf', erase, order],
      erase: [scope, 'keep', order],
      revision: [scope, erase, 'sequence'],
      tie: [scope, erase, 'sequence'],
    };
    return edits[signal]?.join('-');
  }
  function permits(id, next) {
    if (!next) return false;
    const a = id.split('-'),
      b = next.split('-');
    return (
      b.length === 3 &&
      ['guest', 'shelf'].includes(b[0]) &&
      ['skip', 'keep'].includes(b[1]) &&
      ['arrival', 'revision', 'sequence'].includes(b[2]) &&
      a.filter((x, i) => x !== b[i]).length === 1
    );
  }
  function admissible(book, id, receipt, suite) {
    const c = book.candidates[id],
      oracle = c.receipts[suite];
    return (
      !!receipt &&
      receipt.id === id &&
      receipt.suite === suite &&
      receipt.revision === c.revision &&
      receipt.sourceSha === c.sourceSha &&
      receipt.suiteSha === oracle.suiteSha &&
      receipt.results.length === book.suites[suite].length &&
      full(receipt) &&
      receipt.results.every(
        (r, i) =>
          r.id === oracle.results[i].id &&
          r.actual === oracle.results[i].actual &&
          oracle.results[i].pass,
      )
    );
  }
  return { sha, identify, test, full, proposal, permits, admissible };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = MoonVault;
