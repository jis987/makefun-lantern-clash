// Lantern Clash — hand-in program for the best-two-player-fighting-game bounty.
//
// The game itself is plain static files under game/: no build step, no network,
// it plays from any static file server. This program's whole job is the hand-in:
//   1. copy game/ into the output directory,
//   2. copy screenshots/ in beside it,
//   3. write dossier.json with the kit's vendored buildDossier, computed over
//      the finished output so the scorer's rebuild matches byte for byte.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The dossier caps, exactly as the bounty's gate states them.
const DOSSIER_CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
};

/** Recursively copies a directory tree, preserving relative paths. Returns the file count. */
function copyTree(fromDir: string, toDir: string): number {
  mkdirSync(toDir, { recursive: true });
  let files = 0;
  for (const name of readdirSync(fromDir)) {
    const from = join(fromDir, name);
    const to = join(toDir, name);
    if (statSync(from).isDirectory()) files += copyTree(from, to);
    else {
      copyFileSync(from, to);
      files += 1;
    }
  }
  return files;
}

function fail(message: string): never {
  process.stderr.write(`lantern clash: ${message}\n`);
  process.exit(1);
}

const gameDir = join(repoDir, 'game');
const shotsDir = join(repoDir, 'screenshots');
if (!existsSync(gameDir)) fail('game/ is missing');
if (!existsSync(join(gameDir, 'index.html'))) fail('game/index.html is missing');
if (!existsSync(shotsDir)) fail('screenshots/ is missing');

mkdirSync(outputDir, { recursive: true });
const gameFiles = copyTree(gameDir, join(outputDir, 'game'));
const shotFiles = copyTree(shotsDir, join(outputDir, 'screenshots'));
if (shotFiles < 3 || shotFiles > 4) fail(`expected 3 or 4 screenshots, found ${shotFiles}`);

const dossier = buildDossier(outputDir, DOSSIER_CAPS);
if (dossier.length > 1_572_864) fail(`dossier is ${dossier.length} bytes, over the 1.5 MiB cap`);
writeFileSync(join(outputDir, 'dossier.json'), dossier);
process.stdout.write(
  `lantern clash: handed in ${gameFiles} game files, ${shotFiles} screenshots, dossier ${dossier.length} bytes\n`,
);
