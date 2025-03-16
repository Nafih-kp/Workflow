import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./Team.css";

const Team = () => {
  const navigate = useNavigate();
  const [teamName, setTeamName] = useState("");
  const [availableMembers, setAvailableMembers] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [teamLead, setTeamLead] = useState("");
  const [teams, setTeams] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);

  // Fetch current user and team data on component mount
  useEffect(() => {
    // Get the user from localStorage (same as in Profile.js)
    const storedUser = JSON.parse(localStorage.getItem("user"));
    
    if (!storedUser) {
      // Redirect to login if no user found
      navigate("/login");
      return;
    }
    
    setLoading(true);
    setCurrentUser(storedUser);
    console.log("Current user:", storedUser);
    
    // Initialize the component with the authenticated user
    const initializeComponent = async () => {
      try {
        // Fetch available members based on user's role and relationships
        const membersResponse = await axios.get(
          `http://localhost:5000/api/available-members/${storedUser.id}`
        );
        
        console.log("Available members:", membersResponse.data);
        setAvailableMembers(membersResponse.data);
        
        if (membersResponse.data.length === 0) {
          console.log("No available members returned from API");
        }
        
        // Fetch all users for reference (needed for display purposes)
        const usersResponse = await axios.get("http://localhost:5000/api/users");
        setUsers(usersResponse.data);
        
        // Fetch existing teams
        await fetchTeams();
      } catch (error) {
        console.error("Error in initialization:", error);
      } finally {
        setLoading(false);
      }
    };

    initializeComponent();
  }, [navigate]);

  // Function to fetch teams from backend
  const fetchTeams = async () => {
    try {
      // Make sure we're using the current user's ID from state
      // This ensures consistency with who is logged in
      const storedUser = JSON.parse(localStorage.getItem("user"));
      
      const response = await axios.get("http://localhost:5000/api/teams");
      setTeams(response.data);
    } catch (error) {
      console.error("Error fetching teams:", error);
    }
  };

  // Handle selection of members
  const handleMemberSelection = (id) => {
    setSelectedMembers(prev =>
      prev.includes(id) ? prev.filter(member => member !== id) : [...prev, id]
    );
  };

  // Handle form submission
  const handleCreateTeam = async () => {
    if (!teamName || selectedMembers.length === 0 || !teamLead) {
      alert("Please fill all fields before submitting.");
      return;
    }

    try {
      // Include the current user's ID in the request
      await axios.post("http://localhost:5000/api/create-team", {
        teamName,
        members: selectedMembers,
        teamLead,
        createdBy: currentUser.id // Add this line to track who created the team
      });
      
      alert("Team created successfully!");
      
      // Reset form fields after successful submission
      setTeamName("");
      setSelectedMembers([]);
      setTeamLead("");

      // Refresh the teams list to show the newly created team
      fetchTeams();
    } catch (error) {
      console.error("Error creating team:", error);
      alert("Failed to create team. Please try again.");
    }
  };

  // Function to delete a team
  const handleDeleteTeam = async (teamId) => {
    if (!window.confirm("Are you sure you want to delete this team?")) return;

    try {
      await axios.delete(`http://localhost:5000/api/delete-team/${teamId}`);
      alert("Team deleted successfully!");
      fetchTeams(); // Refresh the team list
    } catch (error) {
      console.error("Error deleting team:", error);
      alert("Failed to delete team. Please try again.");
    }
  };

  // Convert member IDs to names
  const getMemberNames = (memberIds) => {
    if (!memberIds) return "No Members";
    return memberIds.split(",").map(id => {
      const user = users.find(u => u.id === parseInt(id));
      return user ? user.name : `Unknown (${id})`;
    }).join(", ");
  };

  return (
    <div className="team">
      <h2>Create a Team</h2>
      
      {loading ? (
        <p>Loading...</p>
      ) : !currentUser ? (
        <p>Please log in to continue</p>
      ) : (
        <>
          {/* Display current user info - Updated to use currentUser from state */}
          <div className="current-user-info">
            <p>Logged in as: {currentUser.name} ({currentUser.role})</p>
          </div>

          {/* Input for Team Name */}
          <div>
            <label>Team Name:</label>
            <input
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="Enter team name"
            />
          </div>

          {/* Select Members Section */}
          <h3>Select Members</h3>
          {availableMembers.length === 0 ? (
            <div className="no-members-message">
              <p>No members available. This could be because:</p>
              <ul>
                <li>You don't have any relationships established in the database</li>
                <li>You're logged in as an employee (employees can't create teams)</li>
              </ul>
              <p>Check the unified_relationships table to make sure proper relationships exist.</p>
            </div>
          ) : (
            <ul>
              {availableMembers.map((user) => (
                <li key={user.id}>
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(user.id)}
                    onChange={() => handleMemberSelection(user.id)}
                  />
                  {user.name} - {user.role}
                </li>
              ))}
            </ul>
          )}

          {/* Select Team Lead Section */}
          <h3>Select Team Lead</h3>
          <select value={teamLead} onChange={(e) => setTeamLead(e.target.value)}>
            <option value="">Select a Team Lead</option>
            {selectedMembers.map((id) => {
              const member = availableMembers.find((u) => u.id === id);
              return member ? <option key={id} value={id}>{member.name}</option> : null;
            })}
          </select>

          {/* Create Team Button */}
          <button 
            onClick={handleCreateTeam}
            disabled={availableMembers.length === 0}
          >
            Create Team
          </button>

          {/* Display Summary */}
          <div>
            <h3>Team Summary</h3>
            <p><strong>Team Name:</strong> {teamName || "N/A"}</p>
            <p>
              <strong>Members:</strong> {
                selectedMembers.map(id => {
                  const member = availableMembers.find(u => u.id === id);
                  return member ? member.name : "Unknown";
                }).join(", ") || "None"
              }
            </p>
            <p>
              <strong>Team Lead:</strong> {
                teamLead ? availableMembers.find(u => u.id === parseInt(teamLead))?.name || "Unknown" : "None"
              }
            </p>
          </div>
        </>
      )}

      {/* Display All Created Teams Below */}
      <div className="team-list">
        <h2>Existing Teams</h2>
        {teams.length === 0 ? (
          <p>No teams created yet.</p>
        ) : (
          <ul>
            {teams.map((team) => (
              <li key={team.id} className="team-item">
                <div className="team-header">
                  <strong>{team.team_name}</strong> 
                  <button onClick={() => handleDeleteTeam(team.id)} className="delete-btn">
                    ❌ Delete
                  </button>
                </div>
                <div className="team-details">
                  <p>Lead: {team.teamLeadName || team.team_lead}</p>
                  <p>Members: {team.memberNames ? team.memberNames.join(", ") : getMemberNames(team.members)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default Team;