import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import '../components/Dashboard.css';

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const [teams, setTeams] = useState([]);
  const [notifications, setNotifications] = useState([]);
  
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (!storedUser || !storedUser.id) {
      console.error("No logged-in user found");
      return;
    }
  
    const headers = { userid: storedUser.id };
    console.log("Headers sent:", headers);  // ✅ Debugging step
  
    // Fetch teams where user is a member or creator
    axios.get("http://localhost:5000/api/teams", { headers })
      .then(response => {
        console.log("Teams fetched:", response.data);
        setTeams(response.data);
      })
      .catch(error => console.error("Error fetching teams:", error));
  }, []);
  ;
  
  return (
    <div className="dashboard">
      <h1>Welcome to Employee Dashboard</h1>
      <button onClick={() => navigate('/employee-reports')}>View Reports</button>
      
      <h3>Your Teams</h3>
      {teams.length > 0 ? (
        <div className="teams-container">
          {teams.map(team => (
            <div key={team.id} className="team-card">
              <h3>{team.team_name}</h3>
              <p>Team Lead: {team.teamLeadName || 'Not assigned'}</p>
            </div>
          ))}
        </div>
      ) : (
        <p>You are not part of any teams yet.</p>
      )}
    </div>
  );
};

export default EmployeeDashboard;
