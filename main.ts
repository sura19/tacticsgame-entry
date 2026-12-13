// Lantern Tide entry program (Node 22, standard library only).
// The playable game lives in game/ as static files with no network requests.
// This program copies game/ and screenshots/ beside this file into the
// output directory (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere)
// and writes dossier.json using the vendored make.fun library, applying
// the same caps the scorer applies so a local run surfaces refusals early.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const entryDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(): number {
  // Fail loudly here rather than handing in a dossier without a game:
  // the scorer needs game/index.html, and local runs are where we see it.
  if (!existsSync(join(entryDir, 'game', 'index.html'))) {
    console.error('Lantern Tide: game/index.html is missing beside main.ts');
    process.exit(1);
  }
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(entryDir, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shots = join(entryDir, 'screenshots');
  let shotCount = 0;
  if (existsSync(shots)) {
    cpSync(shots, join(outputDir, 'screenshots'), { recursive: true });
    shotCount = readdirSync(shots).filter((name) => /\.(png|jpe?g)$/i.test(name)).length;
  }
  return shotCount;
}

function writeDossier(): void {
  try {
    writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
    console.log('Lantern Tide: game, screenshots and dossier.json written to ' + outputDir);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error('Lantern Tide dossier refused: ' + err.message);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

const screenshotsCopied = copyEntry();
writeDossier();
if (!process.exitCode) {
  console.log('Lantern Tide: ' + screenshotsCopied + ' screenshots handed in (cover is first by name).');
}
