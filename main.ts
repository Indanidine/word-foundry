// Word Foundry — the entry program (Node 22, standard library only).
// It hands the game in: copies game/ and screenshots/ from beside this file
// to /output and writes /output/dossier.json, the summary the judge reads,
// with the vendored make.fun library. The game itself is plain static files
// a desktop browser loads offline (game/index.html and its ES modules, no
// library and no network request). Put 3 or 4 PNG or JPEG screenshots in
// screenshots/ (the first by name is the cover) and run it.
//
// Serve it locally with a static server over game/, then open index.html.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of
// game files, in all, or a path under game/ over 1000 bytes: game/ counts
// beside /output's own 1000-entry cap, its screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; print every one we can find, each
  // path with the cap it is over, and exit 1. The grader keeps a run's output
  // from you, so a local run (above) is where you read this before you submit.
  for (const line of dossierRefusals(out, caps)) console.error(line);
  console.error(`dossier: ${err.message}`);
  process.exitCode = 1;
}

// ---- dossier refusals: a compact walk of what buildDossier would refuse ----

/**
 * Every refusal buildDossier would make of the game/ tree and screenshots/
 * under `dir`, one line each. It reads only directory listings and each
 * screenshot's first 8 bytes.
 */
function dossierRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  let entries = 0;
  let bytes = 0;
  const walk = (path: string, rel: string): void => {
    let items;
    try {
      items = readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: ${rel} cannot be read`);
      return;
    }
    for (const item of items) {
      const childRel = rel === '' ? item.name : `${rel}/${item.name}`;
      entries += 1;
      if (Buffer.byteLength(childRel) > (caps.game_path_max_bytes ?? 1000)) {
        found.push(`dossier cap: game/${childRel} is a path of ${n(Buffer.byteLength(childRel))} bytes (max ${n(caps.game_path_max_bytes ?? 1000)})`);
      }
      const child = join(path, item.name);
      if (item.isDirectory()) {
        walk(child, childRel);
      } else if (item.isFile()) {
        bytes += lstatSync(child).size;
      } else {
        found.push(`dossier: game/${childRel} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
  };
  if (!existsSync(gameDir)) {
    found.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
  } else {
    walk(gameDir, '');
    if (entries > (caps.game_max_files ?? Infinity)) {
      found.push(`dossier cap: game/ holds ${n(entries)} entries (max ${n(caps.game_max_files ?? 0)})`);
    }
    if (bytes > (caps.game_max_bytes ?? Infinity)) {
      found.push(`dossier cap: game/ holds ${n(bytes)} bytes (max ${n(caps.game_max_bytes ?? 0)})`);
    }
    if (!existsSync(join(gameDir, 'index.html'))) {
      found.push('dossier: game/index.html is missing');
    }
  }
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'));
    if (shots.length < 3 || shots.length > (caps.screenshots?.max ?? 4)) {
      found.push(`dossier cap: screenshots/ holds ${shots.length} images (need 3 to ${caps.screenshots?.max ?? 4})`);
    }
    for (const shot of shots) {
      const size = lstatSync(join(shotsDir, shot.name)).size;
      if (size > (caps.screenshots?.max_bytes ?? 262144)) {
        found.push(`dossier cap: screenshots/${shot.name} is ${n(size)} bytes (max ${n(caps.screenshots?.max_bytes ?? 0)})`);
      }
    }
  }
  return found;
}
