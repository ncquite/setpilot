import { readFile, mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export function mappingPath() {
  return resolve(process.env.SETPILOT_DATA_DIR || fileURLToPath(new URL("../../", import.meta.url)), "song-pdfs.json");
}

export async function ensurePdfMapping() {
  const path = mappingPath();
  await mkdir(dirname(path), { recursive: true });
  try { await writeFile(path, "{}\n", { flag: "wx" }); }
  catch (err) { if (err.code !== "EEXIST") throw err; }
}

export async function resolveSongPdf(song, path = mappingPath()) {
  const mapping = JSON.parse(await readFile(path, "utf8"));
  if (!mapping || typeof mapping !== "object" || Array.isArray(mapping)) {
    throw new Error("Die PDF-Zuordnung muss ein JSON-Objekt sein.");
  }
  if (!Object.hasOwn(mapping, song)) return null;
  const entry = mapping[song];
  if (!entry || typeof entry.source !== "string" || !entry.source.trim() ||
      !Number.isSafeInteger(entry.page) || entry.page < 1) {
    throw new Error(`Ungültige PDF-Zuordnung für „${song}“: source und page (ab 1) erforderlich.`);
  }
  return { source: resolve(dirname(path), entry.source), page: entry.page };
}
