// Lullock hand-in program (Node 22, standard library only).
//
// The repository root holds this file beside game/, screenshots/ and vendor/.
// Running it stages the playable app for the grader: game/ and screenshots/
// are copied to the output directory and dossier.json is written there with
// the vendored dossier library. Outside the grader container the output
// directory comes from MAKEFUN_OUTPUT_DIR; inside it is /output.
//
// Local check:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const TEXT_CAP_BYTES = 163_840;
const SHOT_COUNT_CAP = 4;
const SHOT_BYTE_CAP = 262_144;
const GAME_ENTRY_CAP = 993;
const GAME_BYTE_CAP = 50_331_648;
const GAME_PATH_CAP = 1_000;
const INDEX_BYTE_CAP = 1_048_576;

function sourceRoot(): string {
  return resolve(dirname(fileURLToPath(import.meta.url)));
}

function targetRoot(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv !== undefined && fromEnv.trim() !== '') return fromEnv;
  return '/output';
}

function dossierCaps(): DossierCaps {
  return {
    text_max_bytes: TEXT_CAP_BYTES,
    screenshots: { max: SHOT_COUNT_CAP, max_bytes: SHOT_BYTE_CAP },
    game_max_files: GAME_ENTRY_CAP,
    game_max_bytes: GAME_BYTE_CAP,
    game_path_max_bytes: GAME_PATH_CAP,
  };
}

function makeFolder(path: string): void {
  mkdirSync(path, { recursive: true });
}

function copyTree(from: string, to: string): void {
  cpSync(from, to, { recursive: true });
}

function stageInputs(repo: string, out: string): void {
  const gameSource = join(repo, 'game');
  if (!existsSync(gameSource) || !lstatSync(gameSource).isDirectory()) {
    throw new Error(`main.ts: game/ not found beside main.ts (looked in ${repo})`);
  }
  makeFolder(out);
  copyTree(gameSource, join(out, 'game'));
  makeFolder(join(out, 'screenshots'));
  const shots = join(repo, 'screenshots');
  if (existsSync(shots) && lstatSync(shots).isDirectory()) copyTree(shots, join(out, 'screenshots'));
}

function countGameEntries(gameDir: string): { entries: number; bytes: number; longestPath: number; links: string[] } {
  let entries = 0;
  let bytes = 0;
  let longestPath = 0;
  const links: string[] = [];
  const pending: string[] = [''];
  while (pending.length > 0) {
    const rel = pending.pop() as string;
    const abs = rel === '' ? gameDir : join(gameDir, rel);
    for (const name of readdirSync(abs)) {
      const childRel = rel === '' ? name : `${rel}/${name}`;
      entries += 1;
      longestPath = Math.max(longestPath, Buffer.byteLength(childRel, 'utf8'));
      const info = lstatSync(join(gameDir, childRel));
      if (info.isDirectory()) pending.push(childRel);
      else if (info.isFile()) bytes += info.size;
      else links.push(childRel);
    }
  }
  return { entries, bytes, longestPath, links };
}

function looksLikeImage(head: Uint8Array): boolean {
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (head.length >= png.length && png.every((b, i) => head[i] === b)) return true;
  return head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
}

function collectProblems(out: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const gameDir = join(out, 'game');
  const shotsDir = join(out, 'screenshots');

  if (!existsSync(gameDir) || !lstatSync(gameDir).isDirectory()) {
    problems.push('game/ is missing or is not a folder');
  } else {
    const indexPath = join(gameDir, 'index.html');
    if (!existsSync(indexPath)) problems.push('game/index.html is missing');
    else if (lstatSync(indexPath).size > INDEX_BYTE_CAP) problems.push('game/index.html is over 1 MiB');
    try {
      const stats = countGameEntries(gameDir);
      if (stats.entries > (caps.game_max_files ?? GAME_ENTRY_CAP)) problems.push(`game/ holds ${stats.entries} entries, over the cap`);
      if (stats.bytes > (caps.game_max_bytes ?? GAME_BYTE_CAP)) problems.push(`game/ files total ${stats.bytes} bytes, over the cap`);
      if (stats.longestPath > (caps.game_path_max_bytes ?? GAME_PATH_CAP)) problems.push('a path under game/ is too long');
      for (const link of stats.links.slice(0, 5)) problems.push(`game/${link} is not a plain file or folder`);
    } catch {
      problems.push('game/ could not be listed');
    }
  }

  if (!existsSync(shotsDir) || !lstatSync(shotsDir).isDirectory()) {
    problems.push('screenshots/ is missing or is not a folder');
  } else {
    const names = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    const maxShots = caps.screenshots?.max ?? SHOT_COUNT_CAP;
    const maxShotBytes = caps.screenshots?.max_bytes ?? SHOT_BYTE_CAP;
    if (names.length === 0) problems.push('screenshots/ holds no image');
    if (names.length > maxShots) problems.push(`screenshots/ holds ${names.length} files, over the cap of ${maxShots}`);
    for (const name of names) {
      const shotPath = join(shotsDir, name);
      if (lstatSync(shotPath).size > maxShotBytes) problems.push(`screenshots/${name} is over ${maxShotBytes} bytes`);
      const head = readFileSync(shotPath).subarray(0, 8);
      if (!looksLikeImage(head)) problems.push(`screenshots/${name} is neither PNG nor JPEG`);
    }
  }
  return problems;
}

function explainRefusal(out: string, caps: DossierCaps, cause: Error): string {
  const problems = collectProblems(out, caps);
  if (problems.length === 0) return `main.ts: dossier.json not written: ${cause.message}`;
  const lines = problems.map((p) => `  - ${p}`);
  return [`main.ts: dossier.json not written (${problems.length} problem(s) found):`, ...lines, `(first refusal: ${cause.message})`].join('\n');
}

function writeDossier(out: string, caps: DossierCaps): void {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
}

function main(): void {
  const repo = sourceRoot();
  const out = targetRoot();
  const caps = dossierCaps();
  stageInputs(repo, out);
  try {
    writeDossier(out, caps);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(explainRefusal(out, caps, err));
    process.exitCode = 1;
  }
}

main();
