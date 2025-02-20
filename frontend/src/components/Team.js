// src/components/Team.js
import React from 'react';

const Team = () => {
  const teamMembers = [
    { id: 1, name: 'Alice', role: 'Developer', email: 'alice@example.com' },
    { id: 2, name: 'Bob', role: 'Designer', email: 'bob@example.com' }
  ];

  return (
    <div className="team">
      <h2>Team Members</h2>
      <table className="task-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Role</th>
            <th>Email</th>
          </tr>
        </thead>
        <tbody>
          {teamMembers.map(member => (
            <tr key={member.id}>
              <td>{member.name}</td>
              <td>{member.role}</td>
              <td>{member.email}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default Team;