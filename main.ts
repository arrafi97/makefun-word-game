// TANGGA KATA — hand-in program (Node 22, standard library only).
// v2: the rally mechanic (three clean climbs light a double-points
// rally), a bigger dictionary (~2,080 words), bigger staircase tiles
// with a climber and a summit flag, and shorter on-screen banners.
//
// What it does: copy this repo's game/ and screenshots/ into the output
// directory, then write dossier.json with the kit's vendored
// buildDossier, so the sealed gate can re-derive the same dossier byte
// for byte. It is pure copying plus one library call: the same input
// files always produce the same output bytes, which is what makes the
// entry reproducible.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, lstatSync, mkdirSync, openSync, closeSync, readFileSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps of the dossier house's gate for this bounty (best-game-01):
// at most 160 KiB of source text, 4 screenshots of at most 256 KiB,
// game/ at most 993 entries and 48 MiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function isDir(path) {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function readDir(path) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    return null;
  }
}

// Walk a directory the way buildDossier does and list everything it
// would refuse, so a local run reports all problems at once instead of
// stopping at the first one.
function findProblems(root) {
  const problems = [];
  const num = (value) => value.toLocaleString('en-US');
  const gameDir = join(root, 'game');
  if (!isDir(gameDir)) {
    problems.push('game/ is missing or not a directory');
  } else {
    let entries = 0;
    let bytes = 0;
    let indexBytes = -1;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop();
      const listing = readDir(rel === '' ? gameDir : join(gameDir, rel));
      if (!listing) {
        problems.push(`game/${rel === '' ? '' : rel + '/'} cannot be read`);
        continue;
      }
      for (const entry of listing) {
        const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(relPath) > caps.game_path_max_bytes) {
          problems.push(`game/${relPath}: path is ${num(Buffer.byteLength(relPath))} bytes (max ${num(caps.game_path_max_bytes)})`);
        }
        entries += 1;
        const full = join(gameDir, relPath);
        const st = lstatSync(full);
        if (st.isDirectory()) stack.push(relPath);
        else if (st.isFile()) {
          bytes += st.size;
          if (relPath === 'index.html') indexBytes = st.size;
        } else {
          problems.push(`game/${relPath} is a link or special file (plain files only)`);
        }
      }
    }
    if (entries > caps.game_max_files) problems.push(`game/ has ${num(entries)} entries (max ${num(caps.game_max_files)})`);
    if (bytes > caps.game_max_bytes) problems.push(`game/ files total ${num(bytes)} bytes (max ${num(caps.game_max_bytes)})`);
    if (indexBytes === -1) problems.push('game/index.html is missing');
    else if (indexBytes > INDEX_HTML_MAX_BYTES) problems.push(`game/index.html is ${num(indexBytes)} bytes (max ${num(INDEX_HTML_MAX_BYTES)})`);
  }
  const shotsDir = join(root, 'screenshots');
  if (!isDir(shotsDir)) {
    problems.push('screenshots/ is missing or not a directory');
  } else {
    const listing = readDir(shotsDir) ?? [];
    const shots = listing.filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => e.name).sort();
    if (shots.length === 0) problems.push('screenshots/ holds no image');
    if (shots.length > Math.min(caps.screenshots.max, DOSSIER_MAX_IMAGES)) {
      problems.push(`screenshots/ has ${shots.length} files (max ${Math.min(caps.screenshots.max, DOSSIER_MAX_IMAGES)})`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name}: bad name (letters, digits, . _ -)`);
      const full = join(shotsDir, name);
      const size = lstatSync(full).size;
      if (size > Math.min(caps.screenshots.max_bytes, DOSSIER_MAX_BYTES)) {
        problems.push(`screenshots/${name} is ${num(size)} bytes (max ${num(Math.min(caps.screenshots.max_bytes, DOSSIER_MAX_BYTES))})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(full, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither PNG nor JPEG`);
    }
  }
  return problems;
}

// Copy one directory tree into the output directory, creating the
// destination first. Screenshots are copied only when the repo has them,
// so a missing screenshots/ is reported by buildDossier, not by us.
function copyTree(source, dest) {
  mkdirSync(dest, { recursive: true });
  cpSync(source, dest, { recursive: true });
}

mkdirSync(out, { recursive: true });
copyTree(join(here, 'game'), join(out, 'game'));
if (existsSync(join(here, 'screenshots'))) {
  copyTree(join(here, 'screenshots'), join(out, 'screenshots'));
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  // Re-read what we wrote and confirm it parses and fits the cap, so a
  // run never reports success while leaving a broken dossier behind.
  const written = JSON.parse(
    readFileSync(join(out, 'dossier.json'), 'utf8'),
  );
  const shotCount = Object.keys(written.images ?? {}).length;
  // The competition's gate caps the dossier at 1.5 MiB, stricter than the
  // kit's own DOSSIER_MAX_BYTES, so report against that number.
  const dossierGateBytes = 1572864;
  if (Buffer.byteLength(dossier) > dossierGateBytes) {
    throw new Error(
      `dossier.json is ${Buffer.byteLength(dossier)} bytes (gate max ${dossierGateBytes})`,
    );
  }
  console.log(
    `TANGGA KATA dossier OK: ${shotCount} screenshots, ` +
      `${Buffer.byteLength(dossier)} bytes (gate max ${dossierGateBytes}).`,
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const problems = findProblems(out);
  const lines = ['main.ts: no dossier.json written: buildDossier refuses this entry.'];
  for (const p of problems) lines.push(`  - ${p}`);
  lines.push(`(buildDossier stopped at the first it met: ${err.message})`);
  console.error(lines.join('\n'));
  process.exitCode = 1;
}
