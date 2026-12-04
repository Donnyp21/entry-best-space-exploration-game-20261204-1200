// Starlume — Chart the Ember Reach: the make.fun hand-in program.
//
// It copies game/ and screenshots/ from this repository into the output
// directory and writes /output/dossier.json with the kit's buildDossier,
// exactly as the kit's library writes it. Run it twice and the bytes
// are identical: the game is deterministic, so the dossier is too.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output.

import { buildDossier } from './vendor/makefun-game.ts';
import {
  cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(fileURLToPath(new URL('.', import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// Start from a clean output directory so a stale file can never leak
// into a later run. Sweep out the entries inside it, never the
// directory itself: the grader hands the output in as a mount point,
// and removing a mount point fails with EBUSY.
mkdirSync(outDir, { recursive: true });
for (const staleEntry of readdirSync(outDir)) {
  rmSync(join(outDir, staleEntry), { recursive: true, force: true });
}
mkdirSync(join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });

const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');
if (!existsSync(gameDir)) throw new Error('game/ is missing from the repository');
if (!existsSync(shotsDir)) throw new Error('screenshots/ is missing from the repository');

cpSync(gameDir, join(outDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

// The caps are the competition's own: 160 KiB of dossier text, at most
// 4 screenshots of 256 KiB each, game/ within its file and size caps.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
console.log(`wrote ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
