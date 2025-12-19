// @ts-nocheck
import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { login, logout, register } from "./controllers/auth.ts";
import { blacklist } from "./services/blacklist.ts";
import { handleWs } from "./services/socket.ts"; 
import { orm } from "./db/drizzle.ts";
import { saveDb } from "./db/connection.ts";
import { migrate } from "npm:drizzle-orm/sql-js/migrator";
import { logger } from "./middleware/logger.ts";
import { tasksRoute } from "./routes/tasks.ts";
import { DB_URL, PORT } from "./config/env.ts";
import { z } from "npm:zod";
import { OpenAPIHono } from "npm:@hono/zod-openapi";

try { await migrate(orm, { migrationsFolder: "./db/migrations" }); } catch (e) {} finally { await saveDb(); }

const app = new OpenAPIHono();
app.doc("/openapi.json", { openapi: "3.0.0", info: { title: "Tasks API", version: "1.0.0" } });
app.use("*", cors({ origin: "*", allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"], allowHeaders: ["content-type", "authorization"], exposeHeaders: ["location"] }));
app.use("*", logger);
app.use("/api/*", async (c, next) => {
  const authHeader = c.req.header("Authorization");
  if (authHeader) {
    const token = authHeader.split(" ")[1];
    if (blacklist.has(token)) return c.json({ message: "Token Revoked" }, 401);
  }
  await next();
});
tasksRoute.use("*", logger);

app.post("/auth/login", login);
app.post("/auth/logout", logout);
app.post("/auth/register", register);
app.route("/api/tasks", tasksRoute);
app.get("/api/hello", (c) => c.json({ msg: "System Online ✅" }));
app.get("/docs", (c) => c.html(`<!doctype html><html><body>Docs</body></html>`));


Deno.serve({ port: 8000 }, (req) => {
  if (req.headers.get("upgrade") === "websocket") {
    const { socket, response } = Deno.upgradeWebSocket(req);
    handleWs(socket);
    return response;
  }
  return app.fetch(req);
});
console.log("🔥 Server running at http://localhost:8000");