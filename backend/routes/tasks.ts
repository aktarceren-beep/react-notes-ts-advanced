import { Hono } from "npm:hono";
import { eq } from "npm:drizzle-orm";
import { orm } from "../db/drizzle.ts";
import { tasks } from "../db/schema.ts";
import { saveDb } from "../db/connection.ts";

import { broadcastRefresh } from "../services/socket.ts";

export const tasksRoute = new Hono();
const kv = await Deno.openKv();
const CACHE_KEY = ["tasks_all"];

tasksRoute.get("/", async (c) => {
    const q = (c.req.query("q") ?? "").toLowerCase();
    if (!q) {
        const cached = await kv.get(CACHE_KEY);
        if (cached.value) return c.json(cached.value);
    }
    let rows = await orm.select().from(tasks).all();
    if (!q) await kv.set(CACHE_KEY, rows);
    if (q) rows = rows.filter((r) => r.title.toLowerCase().includes(q));
    return c.json(rows);
});

tasksRoute.post("/", async (c) => {
    const body = await c.req.json().catch(() => ({}));
    const title = String(body.title ?? "").trim();
    if (!title) return c.json({ error: "title required" }, 400);

    const inserted = await orm.insert(tasks).values({ title, priority: body.priority ?? "medium", status: body.status ?? "todo", module: body.module ?? null }).returning().get();
    await saveDb();
    
    await kv.delete(CACHE_KEY); 
    broadcastRefresh(); 

    return c.json(inserted, 201);
});

tasksRoute.put("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    const patch = await c.req.json().catch(() => ({}));
    const { id: _ignore, ...safePatch } = patch;
    await orm.update(tasks).set(safePatch).where(eq(tasks.id, id)).run();
    const updated = await orm.select().from(tasks).where(eq(tasks.id, id)).get();
    await saveDb();

    await kv.delete(CACHE_KEY);
    broadcastRefresh(); 

    if (!updated) return c.json({ error: "not found" }, 404);
    return c.json(updated);
});

tasksRoute.delete("/:id", async (c) => {
    const id = Number(c.req.param("id"));
    await orm.delete(tasks).where(eq(tasks.id, id)).run();
    await saveDb();

    await kv.delete(CACHE_KEY);
    broadcastRefresh(); 
    return c.json({ ok: true });
});