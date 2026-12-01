// main.ts — EMBERFALL entrypoint (program/v1, Node 22, stdlib only).
// Copies game/ and screenshots/ from this repository to /output (or
// $MAKEFUN_OUTPUT_DIR) and writes /output/dossier.json with buildDossier
// from vendor/makefun-game.ts. Deterministic: same inputs, same bytes.
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Repo dir from this file's own location, NOT process.cwd(): the grader
// runs `node /bot/main.ts` with working directory `/`, so cwd is useless.
const repo = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
for (const dir of ['game', 'screenshots']) {
  const src = join(repo, dir);
  if (!existsSync(src)) throw new Error('missing directory: ' + dir);
  cpSync(src, join(out, dir), { recursive: true });
}

// The bounty needs 3 or 4 screenshots; fail loudly instead of handing
// in a short set that the gate would refuse.
const shots = readdirSync(join(out, 'screenshots')).filter((f) =>
  /\.(png|jpe?g)$/i.test(f),
);
if (shots.length < 3 || shots.length > 4) {
  throw new Error('expected 3-4 screenshots, found ' + shots.length);
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(out, 'dossier.json'), dossier);

// The grader reads /output as a different user: force world-readable
// modes on everything we leave there, whatever the process umask is
// (copies inherit the repo's read-only modes, e.g. 0440/0550 here).
// Never chmod `out` itself: it is the grader's mount point (EPERM).
function chmodTree(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      chmodSync(p, 0o755);
      chmodTree(p);
    } else {
      chmodSync(p, 0o644);
    }
  }
}
chmodTree(out);

console.log(
  'EMBERFALL handed in: ' +
    readdirSync(join(out, 'game'), { recursive: true }).length +
    ' game entries, ' +
    shots.length +
    ' screenshots, dossier ' +
    dossier.length +
    ' bytes -> ' +
    out,
);
