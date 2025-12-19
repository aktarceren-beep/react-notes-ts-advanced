import { useEffect, useMemo, useState } from "react";
import { type Priority, type TaskStatus } from "./taskReducer";
import Modal from "./Modal";
import Sidebar from "./Sidebar";
import { useNavigate } from "react-router-dom"; 

const API = "http://localhost:8000/api";
const WS_URL = "ws://localhost:8000/ws"; 

type TaskRow = { id: number; title: string; status: any; priority: any; };
const STATUSES: TaskStatus[] = ["todo", "in_progress", "done", "blocked", "archived"];
const PRIOS: Priority[] = ["low", "medium", "high"];
const getToken = () => localStorage.getItem("token");

export default function TaskApp() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [filter, setFilter] = useState<any>("all");
  const [q, setQ] = useState("");
  const [isNewOpen, setNewOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftPriority, setDraftPriority] = useState<Priority>("medium");
  const [draftStatus, setDraftStatus] = useState<TaskStatus>("todo");

  useEffect(() => {
    const ws = new WebSocket(WS_URL);
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === "REFRESH") {
        console.log("Sinyal alındı! Yenileniyor...");
        reload(); 
      }
    };
    return () => ws.close();
  }, []);

  const handleLogout = async () => {
    const token = getToken();
    if (token) await fetch("http://localhost:8000/auth/logout", { method: "POST", headers: { "Authorization": `Bearer ${token}` } }).catch(()=>{});
    localStorage.removeItem("token");
    navigate("/login");
  };

  async function reload() {
    const token = getToken();
    if (!token) { navigate("/login"); return; }
    const url = q ? `${API}/tasks?q=${encodeURIComponent(q)}` : `${API}/tasks`;
    
    try {
      const res = await fetch(url, { headers: { "Authorization": `Bearer ${token}` } });
      if (res.status === 401) { handleLogout(); return; }
      setTasks(await res.json());
    } catch (err) {}
  }
  useEffect(() => { reload(); }, [q]);

  async function apiCall(method: string, path: string, body?: any) {
    const token = getToken();
    await fetch(`${API}${path}`, { method, headers: { "content-type": "application/json", "Authorization": `Bearer ${token}` }, body: JSON.stringify(body) });
    reload(); 
  }


  const addFromModal = async () => { if (!draftTitle.trim()) return; await apiCall("POST", "/tasks", { title: draftTitle, priority: draftPriority, status: draftStatus }); setDraftTitle(""); setNewOpen(false); };
  const saveEdit = async (fields: any) => { if (!editId) return; await apiCall("PUT", `/tasks/${editId}`, fields); setEditId(null); };
  const apiDelete = async (id: number) => apiCall("DELETE", `/tasks/${id}`);

  const visible = filter === "all" ? tasks : tasks.filter(t => t.status === filter);
  const filteredVisible = visible.filter(t => !q || t.title.toLowerCase().includes(q.toLowerCase()));
  const counts = { all: tasks.length, byStatus: { todo: 0, in_progress: 0, done: 0, blocked: 0, archived: 0 } } as any;
  for (const t of tasks) counts.byStatus[t.status]++;

  return (
    <div style={{ display: "flex", fontFamily: "sans-serif", minHeight: "100vh" }}>
      <Sidebar active={filter} counts={counts} onPick={setFilter} onNew={() => setNewOpen(true)} onClearDone={() => {}} />
      <main style={{ flex: 1, padding: 20, maxWidth: 800, margin: "0 auto" }}>
        <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
            <h2>Task Manager (Live 🟢)</h2>
            <button onClick={handleLogout} style={{background:'red', color:'white'}}>Logout</button>
        </div>
        <div style={{marginTop: 10, display:'flex', gap: 10}}>
            <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Ara..." style={{padding:8, flex:1}} />
            <button onClick={()=>setNewOpen(true)}>+ New</button>
        </div>
        <ul style={{listStyle:'none', padding:0, marginTop:20}}>
            {filteredVisible.map(t => (
                <li key={t.id} style={{display:'grid', gridTemplateColumns:'1fr auto auto auto auto', gap:10, padding:10, borderBottom:'1px solid #eee', alignItems:'center'}}>
                    <span>{t.title}</span>
                    <select value={t.status} onChange={e => apiCall("PUT", `/tasks/${t.id}`, {status: e.target.value})}> {STATUSES.map(s=><option key={s} value={s}>{s}</option>)} </select>
                    <button onClick={()=>setEditId(t.id)}>✎</button>
                    <button onClick={()=>apiDelete(t.id)}>✕</button>
                </li>
            ))}
        </ul>
      </main>
      {isNewOpen && (
        <div style={{position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.5)', display:'flex', alignItems:'center', justifyContent:'center'}}>
            <div style={{background:'white', padding:20, borderRadius:8, minWidth:300}}>
                <h3>Yeni Görev</h3>
                <input autoFocus value={draftTitle} onChange={e=>setDraftTitle(e.target.value)} placeholder="Başlık" style={{width:'100%', marginBottom:10, padding:8}} />
                <div style={{display:'flex', gap:10}}>
                    <button onClick={()=>setNewOpen(false)}>İptal</button>
                    <button onClick={addFromModal} style={{background:'blue', color:'white'}}>Ekle</button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}