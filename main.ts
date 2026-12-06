// STARFALL DRIFT entry point.
// Packages the static game in ./game and the renders in ./screenshots for make.fun,
// then records the entry with the vendored dossier builder.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const PROJECT_DIR = fileURLToPath(new URL('.', import.meta.url));
const DEFAULT_OUTPUT = '/output';
const DOSSIER_TEXT_LIMIT = 163840;

/** The destination the grader hands us, or /output when it runs outside the container. */
function destination(): string {
  const configured = process.env.MAKEFUN_OUTPUT_DIR;
  return configured !== undefined && configured !== '' ? configured : DEFAULT_OUTPUT;
}

/** Refuse to continue with a one-line explanation and a failure status. */
function halt(reason: string): never {
  console.error(`starfall-drift: ${reason}`);
  process.exit(1);
}

/** Copy a repository directory into place, failing loudly when the source is absent. */
function deliver(source: string, target: string, label: string): void {
  if (!existsSync(source)) halt(`missing ${label} at ${source}`);
  cpSync(source, target, { recursive: true });
}

function assemble(): void {
  const out = destination();

  // The output directory belongs to the grader; create it without touching its mode.
  mkdirSync(out, { recursive: true });

  deliver(join(PROJECT_DIR, 'game'), join(out, 'game'), 'game directory');

  const shotsOut = join(out, 'screenshots');
  mkdirSync(shotsOut, { recursive: true });
  deliver(join(PROJECT_DIR, 'screenshots'), shotsOut, 'screenshots directory');

  const dossierPath = join(out, 'dossier.json');
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(out, { text_max_bytes: DOSSIER_TEXT_LIMIT });
  } catch (error) {
    if (error instanceof DossierError) {
      const cap = error.limit === null ? '' : ` (cap: ${error.limit})`;
      halt(`dossier rejected${cap}: ${error.message}`);
    }
    halt(`dossier build failed: ${(error as Error).message}`);
  }

  writeFileSync(dossierPath, dossier);
  console.log(`starfall-drift: wrote ${dossierPath} (${dossier.length} bytes)`);
}

try {
  assemble();
} catch (error) {
  halt(error instanceof Error ? error.message : String(error));
}
