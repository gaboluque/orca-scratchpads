/** The panel's routes as plain functions: its fetch shim sends {method, path, query, body} here. */
import { createPad, deletePad, listPads, readPad, renamePad, resolveDir, savePad } from "./store.ts";

export interface Env { directory: () => Promise<string> }
export interface Req { method: string; path: string; query: Record<string, string>; body?: any }
export interface Res { status: number; body: unknown }

export function createApi(env: Env) {
  async function route(r: Req): Promise<Res> {
    const dir = resolveDir(await env.directory());
    const ok = (body: unknown): Res => ({ status: 200, body });
    const m = r.method.toUpperCase();
    const name = String(r.body?.name ?? r.query.name ?? "");
    if (r.path === "/api/pads" && m === "GET") return ok({ dir, pads: await listPads(dir) });
    if (r.path === "/api/pad" && m === "GET") return ok(await readPad(dir, name));
    if (r.path === "/api/pad" && m === "POST") return ok(await createPad(dir, name, String(r.body?.content ?? "")));
    if (r.path === "/api/pad" && m === "PUT") {
      const base = typeof r.body?.baseMtime === "number" ? r.body.baseMtime : undefined;
      return ok(await savePad(dir, name, String(r.body?.content ?? ""), base));
    }
    if (r.path === "/api/pad/rename" && m === "POST") return ok(await renamePad(dir, name, String(r.body?.to ?? "")));
    if (r.path === "/api/pad" && m === "DELETE") { await deletePad(dir, name); return ok({ ok: true }); }
    return { status: 404, body: { error: `No route ${m} ${r.path}` } };
  }
  return async (r: Req): Promise<Res> => {
    try { return await route(r); }
    catch (e) {
      const msg = String(e instanceof Error ? e.message : e);
      return { status: msg.startsWith("CONFLICT") ? 409 : 502, body: { error: msg.replace(/^CONFLICT: /, "") } };
    }
  };
}
