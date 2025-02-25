// src/components/Dashboard.js
import React, { useState , useRef } from 'react';
import './Dashboard.css';

const Dashboard = () => {
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [projects, setProjects] = useState([
    { 
      isPublic: true, 
      selectedTeams: [], 
      task: '',
      startDateTime: '',
      endDateTime: '',
      description: '',
      formattedDescription: ''
    },
    { 
      isPublic: true, 
      selectedTeams: [], 
      task: '',
      startDateTime: '',
      endDateTime: '',
      description: '',
      formattedDescription: ''
    },
    { 
      isPublic: true, 
      selectedTeams: [], 
      task: '',
      startDateTime: '',
      endDateTime: '',
      description: '',
      formattedDescription: ''
    },
    { 
      isPublic: true, 
      selectedTeams: [], 
      task: '',
      startDateTime: '',
      endDateTime: '',
      description: '',
      formattedDescription: ''
    }
  ]);
  const [previewData, setPreviewData] = useState(null);
  const [errors, setErrors] = useState({});
  const descRef = useRef(null);

  const formatText = (command) => {
    document.execCommand(command, false, null);
    updateDescription();
  };
  
  const updateDescription = () => {
    const content = descRef.current.innerHTML;
    setProjects(prev => prev.map((proj, i) => 
      i === expandedIndex ? { ...proj, formattedDescription: content } : proj
    ));
  };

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

 

  const validateProject = (index) => {
    const newErrors = {};
    const project = projects[index];
    
    if (!project.task.trim()) newErrors.task = 'Task name is required';
    if (!project.startDateTime) newErrors.startDateTime = 'Start date is required';
    if (!project.endDateTime) newErrors.endDateTime = 'End date is required';
    if (project.startDateTime && project.endDateTime && 
        new Date(project.startDateTime) >= new Date(project.endDateTime)) {
      newErrors.dateRange = 'End date must be after start date';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleConfirm = (index) => {
  if (!validateProject(index)) return;
  console.log("Project saved:", projects[index]);
  setExpandedIndex(null);
};

const handlePreview = (index) => {
  if (validateProject(index)) {
    setExpandedIndex(null); // Close the expanded card
    setPreviewData(projects[index]);
  }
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
      {previewData && (
      <div className="preview-modal">
        <div className="preview-content">
          <h3>{previewData.task}</h3>
          <p><strong>Status:</strong> {previewData.isPublic ? 'Public' : 'Private'}</p>
          <p><strong>Duration:</strong> {previewData.startDateTime} to {previewData.endDateTime}</p>
          <div dangerouslySetInnerHTML={{ __html: previewData.formattedDescription }} />
          <button onClick={() => setPreviewData(null)}>Close</button>
        </div>
      </div>
    )}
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
  <label>Schedule <span className="required">*</span></label>
  <div className="datetime-picker">
    <input
      type="datetime-local"
      value={projects[index].startDateTime}
      onChange={(e) => handleDateChange(index, 'startDateTime', e.target.value)}
      className={errors.startDateTime ? 'error' : ''}
    />
    <span>to</span>
    <input
      type="datetime-local"
      value={projects[index].endDateTime}
      min={projects[index].startDateTime}
      onChange={(e) => handleDateChange(index, 'endDateTime', e.target.value)}
      className={errors.endDateTime ? 'error' : ''}
    />
  </div>
  {errors.dateRange && <span className="error-message">{errors.dateRange}</span>}
</div>


      {/* Description Textarea */}
      <div className="form-group">
  <label>Description</label>
  <div className="rich-text-toolbar">
    <button onClick={() => formatText('bold')}>B</button>
    <button onClick={() => formatText('italic')}>I</button>
    <button onClick={() => formatText('underline')}>U</button>
  </div>
  <div
    ref={descRef}
    className="rich-text-editor"
    contentEditable
    onInput={updateDescription}
    dangerouslySetInnerHTML={{ __html: projects[index].formattedDescription }}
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
                <div className="action-buttons">
                <button className="preview-btn" onClick={() => handlePreview(index)}>
                  Preview
                </button>
                <button className="confirm-btn" onClick={() => handleConfirm(index)}>
                  Confirm
                </button>
              </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;