// Compare project instruction discovery without sending a model request.
// Requires git and either codex (with debug prompt-input) or an installed Pi coding agent.
// node inspect_rulebooks.mjs codex
// node inspect_rulebooks.mjs pi /path/to/node_modules/@earendil-works/pi-coding-agent
// Keep ryokan-fixture.json next to this file. Only synthetic scroll IDs are reported.
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const fixture = JSON.parse(readFileSync(new URL('./ryokan-fixture.json', import.meta.url), 'utf8'));
const [adapter, install] = process.argv.slice(2);
if (!['codex', 'pi'].includes(adapter))
  throw new Error(
    'Choose codex or pi. For Pi, optionally specify its installed package directory.',
  );
const directory = mkdtempSync(join(tmpdir(), 'miko-ryokan-'));
const project = join(directory, 'inn'),
  globalDir = join(directory, 'empty-pi-global');
const tag = 'RYOKAN_' + randomUUID().replaceAll('-', '') + '_';
const markers = new Map(fixture.scrolls.map(([id]) => [tag + id + '_END', id]));
const commands = {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
  timeout: 30000,
  maxBuffer: 32 * 1024 * 1024,
};
try {
  mkdirSync(globalDir);
  mkdirSync(project);
  execFileSync('git', ['init', '-q', project], commands);
  for (const [id, file, note] of fixture.scrolls) {
    const target = join(project, file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, note + '\nPractice scroll ' + tag + id + '_END\n');
  }
  let version, inspect;
  if (adapter === 'codex') {
    version = execFileSync('codex', ['--version'], commands).trim();
    inspect = (cwd) => {
      // Keep the diagnostic transient. Neither its raw output nor user instructions enter the report.
      const reply = execFileSync(
        'codex',
        ['--no-daemon', '-c', 'project_doc_fallback_filenames=[]', 'debug', 'prompt-input'],
        { ...commands, cwd },
      );
      return [
        ...new Set(
          Array.from(reply.matchAll(new RegExp(tag + '[a-z]+_END', 'g')), (m) =>
            markers.get(m[0]),
          ).filter(Boolean),
        ),
      ];
    };
  } else {
    const base = install
      ? resolve(install)
      : join(
          execFileSync('npm', ['root', '-g'], commands).trim(),
          '@earendil-works',
          'pi-coding-agent',
        );
    version = JSON.parse(readFileSync(join(base, 'package.json'), 'utf8')).version;
    const { loadProjectContextFiles } = await import(
      pathToFileURL(join(base, 'dist', 'core', 'resource-loader.js'))
    );
    inspect = (cwd) =>
      loadProjectContextFiles({ cwd, agentDir: globalDir }).flatMap((file) =>
        Array.from(markers, ([mark, id]) => (file.content.includes(mark) ? id : null)).filter(
          Boolean,
        ),
      );
  }
  const rooms = {};
  for (const [room, relative] of Object.entries(fixture.rooms)) {
    rooms[room] = inspect(join(project, relative));
    if (!rooms[room].includes('fox'))
      throw new Error(
        'The root practice scroll was absent. Check the installed version and project instruction configuration.',
      );
  }
  console.log(JSON.stringify({ adapter, version, rooms }, null, 2));
} catch (failure) {
  // Child-process errors can contain prompt output. Retain only an exit status.
  console.error(
    'Rulebook measurement failed. Check the adapter installation and available local diagnostic. Exit status ' +
      (failure.status ?? failure.code ?? 'unavailable') +
      '.',
  );
  process.exitCode = 1;
} finally {
  rmSync(directory, { recursive: true, force: true });
}
