// src/components/Dashboard.js
import React from 'react';

const Dashboard = () => {
  const stats = [
    { title: 'Total Tasks', value: 12 },
    { title: 'Completed Tasks', value: 8 },
    { title: 'Team Members', value: 5 }
  ];

  return (
    <div className="dashboard">
      <h2>Project Overview</h2>
      <div className="stats-container">
        {stats.map((stat, index) => (
          <div className="stat-card" key={index}>
            <h3>{stat.title}</h3>
            <p>{stat.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;