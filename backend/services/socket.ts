// backend/services/socket.ts
// Basit bir WebSocket Yöneticisi
// Bu dosya, bağlı olan tüm kullanıcıları (tarayıcıları) hafızada tutar.

const clients = new Set<WebSocket>();

export const handleWs = (socket: WebSocket) => {
  socket.onopen = () => {
    console.log("🔌 Yeni bir kullanıcı canlı yayına bağlandı!");
    clients.add(socket);
  };

  socket.onclose = () => {
    clients.delete(socket);
  };

  socket.onerror = (e) => {
    console.error("WebSocket Hatası:", e);
    clients.delete(socket);
  };
};

// Tüm kullanıcılara "Hey, veri değişti! Listeyi yenileyin" mesajı atar
export const broadcastRefresh = () => {
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ type: "REFRESH" }));
    }
  }
};