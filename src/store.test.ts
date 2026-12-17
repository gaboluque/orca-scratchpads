import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, utimes } from "node:fs/promises";
import { tmpdir, homedir } from "node:os";
import { join } from "node:path";
import { cleanName, createPad, deletePad, listPads, readPad, renamePad, resolveDir, savePad } from "./store.ts";
import { createApi } from "./api.ts";

const tmp = () => mkdtemp(join(tmpdir(), "pads-"));

test("cleanName: adds .md, keeps a real extension, rejects traversal and hidden names", () => {
  assert.equal(cleanName("ideas"), "ideas.md");
  assert.equal(cleanName(" run.sh "), "run.sh");
  for (const bad of ["", "  ", "../x", "a/b.md", "a\\b", ".env", "..", "a:b"]) assert.throws(() => cleanName(bad), bad);
});
test("resolveDir: default, ~ expansion, absolute", () => {
  assert.equal(resolveDir(""), join(homedir(), "Scratchpads"));
  assert.equal(resolveDir("~/notes"), join(homedir(), "notes"));
  assert.equal(resolveDir("/x/y"), "/x/y");
});
test("list on a missing folder is empty; create makes the folder", async () => {
  const dir = join(await tmp(), "sub");
  assert.deepEqual(await listPads(dir), []);
  await createPad(dir, "a", "hello");
  assert.equal((await listPads(dir))[0].name, "a.md");
});
test("create refuses to overwrite", async () => {
  const dir = await tmp();
  await createPad(dir, "a.md", "1");
  await assert.rejects(createPad(dir, "a.md", "2"), /already exists/);
  assert.equal((await readPad(dir, "a.md")).content, "1");
});
test("list: newest first, skips dotfiles and folders, previews content", async () => {
  const dir = await tmp();
  await createPad(dir, "old.md", "old\n\nnote");
  await createPad(dir, "new.sh", "echo hi");
  await writeFile(join(dir, ".hidden"), "x");
  await utimes(join(dir, "old.md"), new Date(1000), new Date(1000));
  const l = await listPads(dir);
  assert.deepEqual(l.map((p) => p.name), ["new.sh", "old.md"]);
  assert.equal(l[1].preview, "old note");
});
test("save: writes, and a stale baseMtime is a conflict", async () => {
  const dir = await tmp();
  const { mtime } = await createPad(dir, "a.md", "1");
  const s = await savePad(dir, "a.md", "2", mtime);
  assert.equal((await readPad(dir, "a.md")).content, "2");
  await utimes(join(dir, "a.md"), new Date(5000), new Date(5000));
  await assert.rejects(savePad(dir, "a.md", "3", s.mtime), /CONFLICT/);
  await assert.rejects(savePad(dir, "gone.md", "x"), /no longer exists/);
});
test("rename and delete; delete of a missing file is fine", async () => {
  const dir = await tmp();
  await createPad(dir, "a.md", "1");
  await createPad(dir, "b.md", "2");
  await assert.rejects(renamePad(dir, "a.md", "b.md"), /already exists/);
  assert.deepEqual(await renamePad(dir, "a.md", "c"), { name: "c.md" });
  await deletePad(dir, "c.md");
  await deletePad(dir, "c.md");
  assert.deepEqual((await listPads(dir)).map((p) => p.name), ["b.md"]);
});
test("api: routes, 404 and 409", async () => {
  const dir = await tmp();
  const api = createApi({ directory: async () => dir });
  const req = (method: string, path: string, body?: any, query: Record<string, string> = {}) => api({ method, path, query, body });
  assert.equal((await req("POST", "/api/pad", { name: "n", content: "x" })).status, 200);
  assert.equal(((await req("GET", "/api/pads")).body as any).pads.length, 1);
  assert.equal(((await req("GET", "/api/pad", undefined, { name: "n.md" })).body as any).content, "x");
  assert.equal((await req("PUT", "/api/pad", { name: "n.md", content: "y", baseMtime: 1 })).status, 409);
  assert.equal((await req("GET", "/api/pad", undefined, { name: "../etc/passwd" })).status, 502);
  assert.equal((await req("DELETE", "/api/pad", undefined, { name: "n.md" })).status, 200);
  assert.equal((await req("GET", "/api/nope")).status, 404);
});
