// src/App.js
import React from 'react';
import { BrowserRouter as Router, Route, Routes, Link } from 'react-router-dom';
import './App.css';
import Dashboard from './components/Dashboard';
import Tasks from './components/Tasks';
import Team from './components/Team';
import Login from './components/Login';
import Chat from './components/Chat';
import Brainstorm from './components/Brainstorm';

function App() {
  return (
    <Router>
      <div className="app">
        <nav className="sidebar">
          <div className="logo-container">
            <h1 className="logo">WorkFlow</h1>
          </div>
          <ul className="nav-links">
            <li><Link to="/" className="nav-link">Whiteboard</Link></li>
            <li><Link to="/tasks" className="nav-link">Status</Link></li>
          
            <li><Link to="/login" className="nav-link">Calender</Link></li>
            <li><Link to="/chat" className="nav-link">Chat</Link></li>
            <li><Link to="/brainstorm" className="nav-link">BrainStorm</Link></li>
            <li><Link to="/login" className="nav-link">Docs</Link></li>
            <li><Link to="/login" className="nav-link">Profile</Link></li>
            
          </ul>
        </nav>

        <div className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route path="/team" element={<Team />} />
            <Route path="/brainstorm" element={<Brainstorm />} />
            <Route path="/login" element={<Login />} />
            <Route path="/chat" element={<Chat />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}

export default App;