// src/components/Dashboard.js
import React, { useState } from 'react';
import './Dashboard.css'; // Importing the CSS file

const Dashboard = () => {
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [toggleStates, setToggleStates] = useState([false, false, false]); // Individual toggle state for each button

  const toggleExpand = (index) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };
  const toggleButton = (index) => {
    setToggleStates(prev => {
      const newStates = [...prev];
      newStates[index] = !newStates[index];
      return newStates;
    });
  };
  const stats = [
    { title: '+Add Project' },
    { title: '+Add Project' },
    { title: '+Add Project' }
  ];

  return (
    <div className="dashboard">
      <h2>WhiteBoard</h2>
      <div className="stats-container">
        {stats.map((stat, index) => (
          <div 
            className={`stat-card ${expandedIndex === index ? 'expanded' : ''}`} 
            key={index}
          >
            <button className="add-project-btn" onClick={() => toggleExpand(index)}>
              {stat.title}
              </button>
            {expandedIndex === index && (
              <div className="project-popup">
                <p>Public</p>
                <button 
                  className={`toggle-btn ${toggleStates[index] ? 'on' : 'off'}`} 
                  onClick={() => toggleButton(index)}
                >
                  {toggleStates[index] ? 'ON' : 'OFF'}
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
