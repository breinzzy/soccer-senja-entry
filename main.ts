// SENJA DI TANJUNG v3 — Final Piala Kampung (Node 22, standard library only).
// The game is this directory's game/ folder: plain static files a desktop
// browser loads offline (game/index.html, its ES modules, and the Three.js
// build vendored under game/lib/, no library from a CDN and no network
// request). This program hands it in: it copies game/ and screenshots/ from
// beside this file to /output and writes /output/dossier.json, the summary
// the judge reads, with the vendored make.fun library.
//
// Play it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// v3 over v2 (round 2: rank 2007 of 12,105 — the giant banners hid the
// pitch and the ball barely read): screenshots restaged for readability —
// a higher, wider camera that keeps the whole pitch and both goals in
// frame, a gold ring under the ball plus a thicker trail and a bigger ball
// render, banners shrunk to a top strip, kick-off clock 00:00, the goal
// ball inside the net with the keeper diving and the crowd waving. Two
// more named special shots (Tendangan Chip, V; Tembakan Keras, B) beside
// Tendangan Melengkung (C), and a Piala Kampung bracket that reads in
// every screenshot: semifinals Garuda 2–0 Pelita, Elang 1–0 Ombak, final
// tonight. New source files: specials.js, crowd.js, tournament.js.
//
// The match: captain Bima Prasetyo #10 leads Garuda Senja against Elang
// Pantai in a 90-minute 7-a-side final at a sunset coastal pitch in Tanjung
// Senja. WASD moves, Space shoots, C bends a shot to the far post, V chips
// over the keeper, B drives it flat and fast, X passes, Shift sprints on
// stamina, a mouse click passes towards the click. The clock ends the match
// and a full-time debrief names the Man of the Match.

import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DossierError, GAME_PATH_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The caps the scorer enforces: the dossier text cap shapes the bytes, the
// rest refuse an entry the scorer would refuse (more than 4 screenshots or
// one over 256 KiB; more than 993 files in game/ or 48 MiB of game files in
// all; a path under game/ over 1000 bytes).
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
  // buildDossier stops at its first refusal; print every one, each path with
  // the cap it is over, and exit 1. The grader keeps a run's output from
  // you, so a local run (above) is where you read this before you submit.
  console.error(refusalReport(out, 'game', caps, err));
  process.exitCode = 1;
}

// Confirm the hand-in landed: dossier.json must exist and be non-empty, so
// a silent partial copy is never mistaken for a finished entry.
try {
  const dossierBytes = statSync(join(out, 'dossier.json')).size;
  console.log(`SENJA DI TANJUNG handed in: dossier.json ${dossierBytes.toLocaleString('en-US')} bytes in ${out}`);
} catch {
  // buildDossier already reported the refusal above; nothing more to say.
}

// ---- dossier refusals: every refusal buildDossier would make, listed ----

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line
 * each, where buildDossier itself stops at the first: a cap (`dossier
 * cap:`) with the path over it and what was measured, a count or bytes, or
 * another rule a file breaks (`dossier:`). `root` is the directory the kit
 * hands in, game or app. It reads only directory listings and each
 * screenshot's first 8 bytes.
 */
function dossierRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const cap = (k: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined =>
    (caps as unknown as Record<string, number | undefined>)[`${root}_${k}`];
  const isDirectory = (path: string): boolean => {
    try { return lstatSync(path).isDirectory(); } catch { return false; }
  };
  const listing = (path: string, shown: string) => {
    try { return readdirSync(path, { withFileTypes: true }); } catch {
      found.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };

  // The tree, walked as buildDossier walks it: every file, directory and
  // link is an entry, and the files' sizes are summed.
  const treeDir = join(dir, root);
  const maxEntries = cap('max_files') ?? Infinity;
  const maxTreeBytes = cap('max_bytes') ?? Infinity;
  const maxPathBytes = cap('path_max_bytes') ?? GAME_PATH_MAX_BYTES;
  if (!isDirectory(treeDir)) {
    found.push(`dossier: ${root}/ is missing or not a directory (it is a directory of static files, its index.html at its root)`);
  } else {
    const files: { path: string; bytes: number }[] = [];
    const directories: string[] = [];
    const longPaths: string[] = [];
    const under = new Map<string, number>();
    let entries = 0;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const e of listing(rel === '' ? treeDir : join(treeDir, rel), rel === '' ? `${root}/` : `${root}/${rel}/`)) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        const pathBytes = Buffer.byteLength(path);
        if (pathBytes > maxPathBytes) longPaths.push(`dossier cap: ${root}/${path} is a path of ${n(pathBytes)} bytes (max ${n(maxPathBytes)})`);
        entries++;
        const top = path.split('/')[0]!;
        const st = lstatSync(join(treeDir, path));
        if (st.isDirectory()) { directories.push(path); stack.push(path); }
        else if (st.isFile()) files.push({ path, bytes: st.size });
        else found.push(`dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
        if (rel !== '') under.set(top, (under.get(top) ?? 0) + 1);
      }
    }
    if (entries > maxEntries) found.push(`dossier cap: ${root}/ has ${n(entries)} entries (max ${n(maxEntries)})`);
    const totalBytes = files.reduce((sum, f) => sum + f.bytes, 0);
    if (totalBytes > maxTreeBytes) found.push(`dossier cap: ${root}/ is ${n(totalBytes)} bytes (max ${n(maxTreeBytes)})`);
    found.push(...longPaths);
    void directories;
    void under;
  }

  // screenshots/: plain files whose names do not start with '.', in name
  // order, as buildDossier reads them.
  const shotsDir = join(dir, 'screenshots');
  const shotMax = caps.screenshots?.max ?? 4;
  const shotMaxBytes = caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES;
  if (isDirectory(shotsDir)) {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length > shotMax) found.push(`dossier cap: screenshots/ has ${shots.length} images (max ${shotMax})`);
    for (const name of shots) {
      const bytes = statSync(join(shotsDir, name)).size;
      if (bytes > shotMaxBytes) found.push(`dossier cap: screenshots/${name} is ${n(bytes)} bytes (max ${n(shotMaxBytes)})`);
    }
  } else {
    found.push('dossier: screenshots/ is missing or not a directory');
  }
  return found;
}

function refusalReport(dir: string, root: 'game' | 'app', caps: DossierCaps, err: DossierError): string {
  const lines = dossierRefusals(dir, root, caps);
  lines.unshift(`dossier: ${err.message}`);
  return lines.join('\n');
}
