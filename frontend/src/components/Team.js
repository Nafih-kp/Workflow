import React, { useState, useEffect } from "react";
import axios from "axios";
import "./Team.css";

const Team = () => {
  const [teamName, setTeamName] = useState("");
  const [users, setUsers] = useState([]);
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [teamLead, setTeamLead] = useState("");
  const [teams, setTeams] = useState([]); // ✅ State to store created teams

  // Fetch all users from the database
  useEffect(() => {
    axios.get("http://localhost:5000/api/users")
      .then((response) => setUsers(response.data))
      .catch((error) => console.error("Error fetching users:", error));

    fetchTeams(); // ✅ Fetch teams when component loads
  }, []);

  // ✅ Function to fetch teams from backend
  const fetchTeams = () => {
    axios.get("http://localhost:5000/api/teams")
      .then((response) => setTeams(response.data))
      .catch((error) => console.error("Error fetching teams:", error));
  };

  // Handle selection of members
  const handleMemberSelection = (id) => {
    setSelectedMembers((prev) =>
      prev.includes(id) ? prev.filter((member) => member !== id) : [...prev, id]
    );
  };

  // Handle form submission
  const handleCreateTeam = () => {
    if (!teamName || selectedMembers.length === 0 || !teamLead) {
      alert("Please fill all fields before submitting.");
      return;
    }

    axios.post("http://localhost:5000/api/create-team", {
      teamName,
      members: selectedMembers,
      teamLead,
    })
      .then(() => {
        alert("Team created successfully!");
        
        // ✅ Reset form fields after successful submission
        setTeamName("");
        setSelectedMembers([]);
        setTeamLead("");

        // ✅ Refresh the teams list to show the newly created team
        fetchTeams();
      })
      .catch((error) => console.error("Error creating team:", error));
  };

   // Function to delete a team
   const handleDeleteTeam = (teamId) => {
    if (!window.confirm("Are you sure you want to delete this team?")) return;

    axios.delete(`http://localhost:5000/api/delete-team/${teamId}`)
      .then(() => {
        alert("Team deleted successfully!");
        fetchTeams(); // Refresh the team list
      })
      .catch((error) => console.error("Error deleting team:", error));
  };

   // Convert member IDs to names
   const getMemberNames = (memberIds) => {
    if (!memberIds) return "No Members";
    return memberIds.split(",").map(id => {
      const user = users.find(u => u.id === parseInt(id)); // Convert ID to number and find user
      return user ? user.name : `Unknown (${id})`; // If user not found, show ID as fallback
    }).join(", ");
  };

  return (
    <div className="team">
      <h2>Create a Team</h2>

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
      <ul>
        {users.map((user) => (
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

      {/* Select Team Lead Section */}
      <h3>Select Team Lead</h3>
      <select value={teamLead} onChange={(e) => setTeamLead(e.target.value)}>
        <option value="">Select a Team Lead</option>
        {selectedMembers.map((id) => {
          const member = users.find((u) => u.id === id);
          return <option key={id} value={member.name}>{member.name}</option>;
        })}
      </select>

      {/* Create Team Button */}
      <button onClick={handleCreateTeam}>Create Team</button>

      {/* Display Summary */}
      <div>
        <h3>Team Summary</h3>
        <p><strong>Team Name:</strong> {teamName || "N/A"}</p>
        <p><strong>Members:</strong> {selectedMembers.map(id => users.find(u => u.id === id)?.name).join(", ") || "None"}</p>
        <p><strong>Team Lead:</strong> {teamLead || "None"}</p>
      </div>

       {/* ✅ Display All Created Teams Below */}
       <div className="team-list">
        <h2>Existing Teams</h2>
        {teams.length === 0 ? (
          <p>No teams created yet.</p>
        ) : (
          <ul>
            {teams.map((team) => (
              <li key={team.id} style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <strong>{team.team_name}</strong> 
                <button onClick={() => handleDeleteTeam(team.id)} style={{ color: "red", cursor: "pointer" }}>
                  ❌ Delete
                </button> 
                <br />
                <span>Lead: {team.team_lead}</span> <br />
                <span>Members: {getMemberNames(team.members)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default Team;