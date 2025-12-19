import express from "express";
import cors from "cors";
import { WebSocketServer } from "ws";

const app = express();
app.use(cors());
app.use(express.json());

let tasks = [];

const server = app.listen(8000, () => {
  console.log("Backend running on http://localhost:8000");
});

const wss = new WebSocketServer({ server });

function broadcast(msg) {
  wss.clients.forEach((client) => {
    if (client.readyState === 1) client.send(JSON.stringify(msg));
  });
}

app.get("/api/tasks", (req, res) => {
  res.json(tasks);
});

app.post("/api/tasks", (req, res) => {
  const newTask = { 
    id: Date.now(), 
    title: req.body.title, 
    status: req.body.status || "todo",
    priority: req.body.priority || "medium"
  };
  tasks.push(newTask); 
  broadcast({ type: "REFRESH" }); 
  res.status(201).json(newTask);
});

// PATCH yerine PUT yaptık ve tüm gövdeyi (body) kabul ediyoruz
app.put("/api/tasks/:id", (req, res) => {
  const { id } = req.params;
  tasks = tasks.map((t) => (t.id === Number(id) ? { ...t, ...req.body } : t));
  broadcast({ type: "REFRESH" });
  res.json({ success: true });
});

app.delete("/api/tasks/:id", (req, res) => {
  const { id } = req.params;
  tasks = tasks.filter((t) => t.id !== Number(id));
  broadcast({ type: "REFRESH" });
  res.json({ success: true });
});