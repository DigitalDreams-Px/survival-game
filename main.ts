// main.ts — Emberfall Vale entry program (Node 22, standard library only).
//
// Copies game/ and screenshots/ from beside this file into the output
// directory (MAKEFUN_OUTPUT_DIR, else /output) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// The two grader runs must produce byte-identical output, so the copy is
// a plain recursive file copy in sorted order and nothing here depends on
// the clock, the environment or file timestamps.

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function repoRoot(): string {
  return dirname(fileURLToPath(import.meta.url));
}

function outputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  return resolve(fromEnv && fromEnv.length > 0 ? fromEnv : '/output');
}

function listFilesSorted(dir: string): string[] {
  const found: string[] = [];
  const walk = (d: string): void => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      const st = statSync(p);
      if (st.isDirectory()) walk(p);
      else if (st.isFile()) found.push(p);
    }
  };
  walk(dir);
  return found;
}

function main(): void {
  const root = repoRoot();
  const out = outputDir();
  const gameDir = join(root, 'game');
  const shotsDir = join(root, 'screenshots');

  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
    fail(`game/ directory not found beside main.ts (looked in ${gameDir})`);
  }
  if (!existsSync(join(gameDir, 'index.html'))) {
    fail('game/index.html is missing; the game cannot be handed in without it');
  }
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
    fail(`screenshots/ directory not found beside main.ts (looked in ${shotsDir})`);
  }
  const shots = listFilesSorted(shotsDir);
  if (shots.length < 3 || shots.length > 4) {
    fail(`screenshots/ must hold 3 or 4 images, found ${shots.length}`);
  }

  // Start from a clean output directory so stale files can never leak in.
  // NOTE: the output directory itself is a mount point owned by the grader
  // and cannot be removed, renamed or chmodded (removing it fails with
  // EACCES and exits 1), so clear only the entries inside it.
  mkdirSync(out, { recursive: true });
  for (const name of readdirSync(out)) {
    rmSync(join(out, name), { recursive: true, force: true });
  }
  mkdirSync(join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });

  cpSync(gameDir, join(out, 'game'), { recursive: true });
  cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(out, CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      const limit = (err as { limit?: string }).limit;
      fail(
        `buildDossier refused the entry${limit ? ` (limit: ${limit})` : ''}: ${err.message}\n` +
          'Fix the game or screenshots so they fit the caps, then run main.ts again.',
      );
    }
    throw err;
  }
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`main.ts: wrote ${join(out, 'dossier.json')} (${dossier.length} bytes)`);
  console.log(`main.ts: copied game/ and ${shots.length} screenshot(s) to ${out}`);
}

main();
