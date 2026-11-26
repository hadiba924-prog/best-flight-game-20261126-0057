import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Repo root is the directory holding this entrypoint (main.ts lives at the
// root of the submitted repository, next to game/ and screenshots/).
const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const GAME_DIR = join(repoRoot, 'game');
const SCREENSHOTS_DIR = join(repoRoot, 'screenshots');

// Empty the output directory WITHOUT ever removing the directory itself.
// $MAKEFUN_OUTPUT_DIR is a mount point on the grader, so rmSync(outDir)
// fails with "Device or resource busy". Removing only the children is safe
// on a mount point and on a plain directory alike. Children are removed in
// sorted order so the clearing step itself is deterministic.
function clearOutputDir(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const child of readdirSync(dir).sort()) {
    rmSync(join(dir, child), { recursive: true, force: true });
  }
}

function main(): void {
  if (!existsSync(GAME_DIR)) {
    throw new Error(`game/ directory missing from repository root: ${GAME_DIR}`);
  }
  if (!existsSync(SCREENSHOTS_DIR)) {
    throw new Error(`screenshots/ directory missing from repository root: ${SCREENSHOTS_DIR}`);
  }

  clearOutputDir(outDir);

  cpSync(GAME_DIR, join(outDir, 'game'), { recursive: true });
  cpSync(SCREENSHOTS_DIR, join(outDir, 'screenshots'), { recursive: true });

  const dossier = buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });

  writeFileSync(join(outDir, 'dossier.json'), dossier);
}

main();
