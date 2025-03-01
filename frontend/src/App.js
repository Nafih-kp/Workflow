import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Route, Routes, Navigate, Link } from "react-router-dom";
import "./App.css";
import Dashboard from "./components/Dashboard";
import Tasks from "./components/Tasks";
import Team from "./components/Team";
import Login from "./components/Login";
import Chat from "./components/Chat";
import Brainstorm from "./components/Brainstorm";
import MeetingCalendar from "./components/Calendar";

function App() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const loggedInUser = localStorage.getItem("user");
    if (loggedInUser) {
      setUser(JSON.parse(loggedInUser));
    }
  }, []);

  const handleLogin = (userData) => {
    setUser(userData);
    localStorage.setItem("user", JSON.stringify(userData));
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem("user");
  };

  return (
    <Router>
      <div className="app">
        {!user ? (
          <Routes>
            <Route path="/login" element={<Login onLogin={handleLogin} />} />
            <Route path="/*" element={<Navigate to="/login" />} />
          </Routes>
        ) : (
          <>
            {/* ✅ Sidebar should be OUTSIDE <Routes> */}
            <nav className="sidebar">
              <div className="logo-container">
                <h1 className="logo">WorkFlow</h1>
              </div>
              <ul className="nav-links">
                <li><Link to="/">Dashboard</Link></li>
                <li><Link to="/tasks">Tasks</Link></li>
                <li><Link to="/calendar">Calendar</Link></li>
                <li><Link to="/chat">Chat</Link></li>
                <li><Link to="/brainstorm">Brainstorm</Link></li>
                <li><Link to="/team">Team</Link></li>
                <li><button onClick={handleLogout}>Logout</button></li>
              </ul>
            </nav>

            {/* ✅ Routes should ONLY contain <Route> components */}
            <div className="main-content">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/calendar" element={<MeetingCalendar />} />
                <Route path="/team" element={<Team />} />
                <Route path="/brainstorm" element={<Brainstorm />} />
                <Route path="/chat" element={<Chat />} />
                <Route path="/login" element={<Navigate to="/" />} />
              </Routes>
            </div>
          </>
        )}
      </div>
    </Router>
  );
}

export default App;
