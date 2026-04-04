import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Chat from './pages/Chat';
import Nutrition from './pages/Nutrition';

function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (storedUser && token) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const handleLogin = (userData, token) => {
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('token', token);
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <Router>
      <Navbar user={user} onLogout={handleLogout} />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={
          user ? <Navigate to="/chat" /> : <Login onLogin={handleLogin} />
        } />
        <Route path="/register" element={
          user ? <Navigate to="/chat" /> : <Register onLogin={handleLogin} />
        } />
        <Route path="/chat" element={
          user ? <Chat user={user} /> : <Navigate to="/login" />
        } />
        <Route path="/nutrition" element={
          user ? <Nutrition user={user} /> : <Navigate to="/login" />
        } />
      </Routes>
      <footer className="footer">
        &copy; 2026 TREN — Bench, Deadlift, Squat, Muscles. All rights reserved.
      </footer>
    </Router>
  );
}

export default App;
