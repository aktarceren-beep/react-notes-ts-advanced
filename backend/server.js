import express from "express";
import cors from "cors";
import { WebSocketServer } from "ws";

const app = express();
app.use(cors());
app.use(express.json());


let tasks = [];

const server = app.listen(8000, () => {
  console.log("backend running on 8000");
});

const wss = new WebSocketServer({ server });

wss.on("connection", (ws) => {
  console.log("client connected");
  ws.on("close", () => console.log("client disconnected"));
});

function broadcast(msg) {
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(JSON.stringify(msg));
    }
  });
}

app.get("/api/tasks", (req, res) => {
  res.json(tasks);
});


app.post("/api/tasks", (req, res) => {
  const newTask = { 
    id: Date.now(), 
    title: req.body.title, 
    status: req.body.status || "todo" 
  };
  tasks.push(newTask); 
  broadcast({ type: "REFRESH" }); 
  res.status(201).json(newTask);
});


app.delete("/api/tasks/:id", (req, res) => {
  const { id } = req.params;
  tasks = tasks.filter((t) => t.id !== Number(id));
  broadcast({ type: "REFRESH" });
  res.json({ success: true });
});


app.patch("/api/tasks/:id", (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  tasks = tasks.map((t) => (t.id === Number(id) ? { ...t, status } : t));
  broadcast({ type: "REFRESH" });
  res.json({ success: true });
});

app.get("/api/test", (req, res) => {
  broadcast({ type: "REFRESH" });
  res.json({ ok: true });
});