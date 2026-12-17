/** Scratchpad files: plain files in one flat folder. Pure fs, no Orca, so it can be tested alone. */
import { mkdir, readdir, readFile, rename, stat, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";

export interface Pad { name: string; size: number; mtime: number; preview: string }

/** Largest file the panel will open or save. */
export const MAX_BYTES = 2 * 1024 * 1024;
export const DEFAULT_EXT = ".md";
const NAME_RE = /^[^/\\\0:*?"<>|]{1,120}$/;

/** `~` expanded, empty falls back to ~/Scratchpads. */
export function resolveDir(setting: string): string {
  const s = setting.trim();
  if (!s) return join(homedir(), "Scratchpads");
  if (s === "~") return homedir();
  return resolve(s.startsWith("~/") ? join(homedir(), s.slice(2)) : s);
}

/** A file name inside the folder: no separators or dots-only names, and `.md` when no extension was given. */
export function cleanName(raw: string): string {
  let n = raw.trim();
  if (!n) throw new Error("Name cannot be empty.");
  if (!/\.[A-Za-z0-9]{1,8}$/.test(n)) n += DEFAULT_EXT;
  if (!NAME_RE.test(n) || n === "." || n === ".." || n.startsWith(".")) throw new Error(`"${raw.trim().slice(0, 40)}" is not a valid file name.`);
  return n;
}

const pathOf = (dir: string, name: string) => join(dir, cleanName(name));
const exists = (p: string) => stat(p).then(() => true, () => false);
const isMissing = (e: unknown) => (e as { code?: string })?.code === "ENOENT";

export async function listPads(dir: string): Promise<Pad[]> {
  let names: string[];
  try { names = await readdir(dir); } catch (e) { if (isMissing(e)) return []; throw e; }
  const pads: Pad[] = [];
  for (const name of names) {
    if (name.startsWith(".")) continue;
    const p = join(dir, name);
    const st = await stat(p).catch(() => null);
    if (!st?.isFile()) continue;
    let preview = "";
    if (st.size <= MAX_BYTES) preview = (await readFile(p, "utf8").catch(() => "")).replace(/\s+/g, " ").trim().slice(0, 160);
    pads.push({ name, size: st.size, mtime: st.mtimeMs, preview });
  }
  return pads.sort((a, b) => b.mtime - a.mtime);
}

export async function readPad(dir: string, name: string): Promise<{ name: string; content: string; mtime: number }> {
  const p = pathOf(dir, name);
  const st = await stat(p).catch((e) => { throw isMissing(e) ? new Error("That file no longer exists.") : e; });
  if (st.size > MAX_BYTES) throw new Error("File is too large to open here (over 2 MB).");
  return { name: cleanName(name), content: await readFile(p, "utf8"), mtime: st.mtimeMs };
}

/** Creates the file; refuses to overwrite one that exists. */
export async function createPad(dir: string, name: string, content = ""): Promise<Pad> {
  const n = cleanName(name);
  await mkdir(dir, { recursive: true });
  try { await writeFile(join(dir, n), content, { encoding: "utf8", flag: "wx" }); }
  catch (e) { if ((e as { code?: string }).code === "EEXIST") throw new Error(`${n} already exists.`); throw e; }
  const st = await stat(join(dir, n));
  return { name: n, size: st.size, mtime: st.mtimeMs, preview: content.replace(/\s+/g, " ").trim().slice(0, 160) };
}

/** Overwrites an existing file. `baseMtime` guards against clobbering a change made outside the panel. */
export async function savePad(dir: string, name: string, content: string, baseMtime?: number): Promise<{ mtime: number }> {
  if (Buffer.byteLength(content) > MAX_BYTES) throw new Error("Content is too large (over 2 MB).");
  const p = pathOf(dir, name);
  const st = await stat(p).catch((e) => { throw isMissing(e) ? new Error("That file no longer exists.") : e; });
  if (baseMtime !== undefined && Math.abs(st.mtimeMs - baseMtime) > 1) throw new Error("CONFLICT: the file changed outside the panel. Reload it.");
  await writeFile(p, content, "utf8");
  return { mtime: (await stat(p)).mtimeMs };
}

export async function renamePad(dir: string, from: string, to: string): Promise<{ name: string }> {
  const a = pathOf(dir, from), n = cleanName(to), b = join(dir, n);
  if (a === b) return { name: n };
  if (await exists(b)) throw new Error(`${n} already exists.`);
  await rename(a, b).catch((e) => { throw isMissing(e) ? new Error("That file no longer exists.") : e; });
  return { name: n };
}

export async function deletePad(dir: string, name: string): Promise<void> {
  await unlink(pathOf(dir, name)).catch((e) => { if (!isMissing(e)) throw e; });
}
