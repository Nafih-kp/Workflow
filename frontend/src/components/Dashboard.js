// src/components/Dashboard.js
import React, { useState } from 'react';
import './Dashboard.css';

const Dashboard = () => {
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [projects, setProjects] = useState([
    { 
      isPublic: true, 
      selectedTeams: [], 
      task: '',
      startDate: '',
      endDate: '',
      description: ''
    },
    { 
      isPublic: true, 
      selectedTeams: [], 
      task: '',
      startDate: '',
      endDate: '',
      description: ''
    },
    { 
      isPublic: true, 
      selectedTeams: [], 
      task: '',
      startDate: '',
      endDate: '',
      description: ''
    },
    { 
      isPublic: true, 
      selectedTeams: [], 
      task: '',
      startDate: '',
      endDate: '',
      description: ''
    }
  ]);

  const toggleExpand = (index) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  const togglePrivacy = (index) => {
    setProjects(prev => prev.map((proj, i) => 
      i === index ? { ...proj, isPublic: !proj.isPublic } : proj
    ));
  };

  const handleTeamSelect = (index, team) => {
    setProjects(prev => prev.map((proj, i) => {
      if (i === index) {
        const teams = proj.selectedTeams.includes(team)
          ? proj.selectedTeams.filter(t => t !== team)
          : [...proj.selectedTeams, team];
        return { ...proj, selectedTeams: teams };
      }
      return proj;
    }));
  };

  const handleTaskInput = (index, value) => {
    setProjects(prev => prev.map((proj, i) => 
      i === index ? { ...proj, task: value } : proj
    ));
  };



  // Add these new handlers
  const handleDateChange = (index, field, value) => {
    setProjects(prev => prev.map((proj, i) => 
      i === index ? { ...proj, [field]: value } : proj
    ));
  };

  const handleDescriptionChange = (index, value) => {
    setProjects(prev => prev.map((proj, i) => 
      i === index ? { ...proj, description: value } : proj
    ));
  };

  const handleConfirm = (index) => {
    // Add your confirmation logic here
    console.log("Project saved:", projects[index]);
    setExpandedIndex(null);
  };

  const stats = [
    { title: '+Add Project' },
    { title: '+Add Project' },
    { title: '+Add Project' },
    { title: '+Add Project' }
  ];

  // Sample team data
  const teams = ['Team 1', 'Team 2', 'Team 3', 'Team 4'];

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
                <div className="privacy-section">
                  <span>{projects[index].isPublic ? 'Public' : 'Private'}</span>
                  <button 
                    className={`toggle-btn ${projects[index].isPublic ? 'on' : 'off'}`}
                    onClick={() => togglePrivacy(index)}
                  >
                    {projects[index].isPublic ? 'PUBLIC' : 'PRIVATE'}
                  </button>
                </div>

               

                <div className="task-input">
                  <input
                    type="text"
                    placeholder="Enter task name"
                    value={projects[index].task}
                    onChange={(e) => handleTaskInput(index, e.target.value)}
                  />
                </div>
                <div className="form-group">
        <label>Task Name:</label>
        <input
          type="text"
          value={projects[index].task}
          onChange={(e) => handleTaskInput(index, e.target.value)}
          placeholder="Enter task name"
        />
      </div>

      {/* Duration Picker */}
      <div className="form-group">
        <label>Task Duration:</label>
        <div className="date-picker">
          <input
            type="date"
            value={projects[index].startDate}
            onChange={(e) => handleDateChange(index, 'startDate', e.target.value)}
            min={new Date().toISOString().split('T')[0]}
          />
          <span>to</span>
          <input
            type="date"
            value={projects[index].endDate}
            onChange={(e) => handleDateChange(index, 'endDate', e.target.value)}
            min={projects[index].startDate || new Date().toISOString().split('T')[0]}
          />
        </div>
      </div>

      {/* Description Textarea */}
      <div className="form-group">
        <label>Task Description:</label>
        <textarea
          value={projects[index].description}
          onChange={(e) => handleDescriptionChange(index, e.target.value)}
          placeholder="Enter detailed description..."
          rows="4"
        />
      </div>
      {!projects[index].isPublic && (
                  <div className="team-sidebar">
                    <h4>Select Teams:</h4>
                    {teams.map(team => (
                      <label key={team} className="team-option">
                        <input
                          type="checkbox"
                          checked={projects[index].selectedTeams.includes(team)}
                          onChange={() => handleTeamSelect(index, team)}
                        />
                        {team}
                      </label>
                    ))}
                  </div>
                )}
                <button 
                  className="confirm-btn"
                  onClick={() => handleConfirm(index)}
                >
                  OK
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