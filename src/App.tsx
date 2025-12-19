// frontend/src/App.tsx

import './App.css'

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './Login';
import Register from './Register'; // Yeni eklediğimiz sayfa
import TaskApp from './TaskApp';   // Senin ana uygulaman


function PrivateRoute({ children }: { children: any }) {
  const token = localStorage.getItem("token");
  return token ? children : <Navigate to="/login" />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Giriş Yap Sayfası */}
        <Route path="/login" element={<Login />} />
        
        {/* Kayıt Ol Sayfası (YENİ) */}
        <Route path="/register" element={<Register />} />
        
        {/* Ana Sayfa (Korumalı - Sadece giriş yapanlar görür) */}
        <Route 
          path="/" 
          element={
            <PrivateRoute>
              <TaskApp />
            </PrivateRoute>
          } 
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;