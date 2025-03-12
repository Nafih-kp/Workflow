import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import '../components/Dashboard.css';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [userRole, setUserRole] = useState(null);
  const [expandedIndex, setExpandedIndex] = useState(null);
  const [teams, setTeams] = useState([]);
  const [projects, setProjects] = useState({});
  const [teamProjects, setTeamProjects] = useState({}); // Store all projects for each team
  const [expandedProjectId, setExpandedProjectId] = useState(null); // Track which project is expanded
  const [errors, setErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState(null);
  const descRefs = useRef({});

  // Fetch user role from localStorage
  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user'));
    if (userData?.role) {
      setUserRole(userData.role);
    } else {
      navigate('/login');
    }
  }, [navigate]);

  // Fetch teams and initialize projects
  useEffect(() => {
    // Define fetchTeamProjects inside the effect
    const fetchTeamProjects = (teamId) => {
      axios.get(`http://localhost:5000/api/projects/${teamId}`)
        .then((response) => {
          setTeamProjects(prev => ({
            ...prev,
            [teamId]: response.data
          }));
          
          if (response.data.length > 0) {
            // Initialize form with empty values for new projects
            setProjects(prev => ({
              ...prev,
              [teamId]: {
                task: '',
                startDateTime: '',
                endDateTime: '',
                description: '',
                formattedDescription: '',
                priority: 'medium'
              }
            }));
          }
        })
        .catch((error) => console.error(`Error fetching projects for team ${teamId}:`, error));
    };
    
    axios.get("http://localhost:5000/api/teams")
      .then((response) => {
        setTeams(response.data);
        const initialProjects = response.data.reduce((acc, team) => ({
          ...acc,
          [team.id]: {
            task: '',
            startDateTime: '',
            endDateTime: '',
            description: '',
            formattedDescription: '',
            priority: 'medium'
          }
        }), {});
        setProjects(initialProjects);
        
        // Fetch existing projects for each team
        response.data.forEach(team => {
          fetchTeamProjects(team.id);
        });
      })
      .catch((error) => console.error("Error fetching teams:", error));
  }, []);

  // Format date for display
  const formatDateForDisplay = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  

  // Rich text formatting functions
  const formatText = (teamId, command) => {
    const div = descRefs.current[teamId];
    if (div) {
      div.focus();
      document.execCommand(command, false, null);
      const event = new Event('input', { bubbles: true });
      div.dispatchEvent(event);
    }
  };

  const updateDescription = (teamId, content) => {
    const selection = window.getSelection();
    const range = document.createRange();
    const div = descRefs.current[teamId];
    const cursorPosition = selection.anchorOffset;

    setProjects(prev => ({
      ...prev,
      [teamId]: { ...prev[teamId], formattedDescription: content }
    }));

    setTimeout(() => {
      if (div.childNodes.length > 0) {
        range.setStart(div.childNodes[0], Math.min(cursorPosition, div.childNodes[0].length));
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    }, 0);
  };

  // Form handlers
  const handleTaskInput = (teamId, value) => {
    setProjects(prev => ({
      ...prev,
      [teamId]: { ...prev[teamId], task: value }
    }));
  };

  const handleDateChange = (teamId, field, value) => {
    setProjects(prev => ({
      ...prev,
      [teamId]: { ...prev[teamId], [field]: value }
    }));
  };

  const handlePriorityChange = (teamId, value) => {
    setProjects(prev => ({
      ...prev,
      [teamId]: { ...prev[teamId], priority: value }
    }));
  };

  // Validation
  const validateProject = (teamId) => {
    const newErrors = {};
    const project = projects[teamId];
    
    if (!project.task.trim()) newErrors.task = 'Task name is required';
    if (!project.startDateTime) newErrors.startDateTime = 'Start date is required';
    if (!project.endDateTime) newErrors.endDateTime = 'End date is required';
    if (project.startDateTime && project.endDateTime && 
        new Date(project.startDateTime) >= new Date(project.endDateTime)) {
      newErrors.dateRange = 'End date must be after start date';
    }
    
    setErrors(prev => ({ ...prev, [teamId]: newErrors }));
    return Object.keys(newErrors).length === 0;
  };

  // Save project to database
  const saveProject = (teamId) => {
    const project = projects[teamId];
    
    const projectData = {
      teamId: teamId,
      task: project.task,
      startDateTime: project.startDateTime,
      endDateTime: project.endDateTime,
      description: project.formattedDescription,
      priority: project.priority
    };

    console.log("Sending project data:", projectData);

    axios.post('http://localhost:5000/api/projects', projectData)
      .then(response => {
        console.log("Project saved successfully:", response.data);
        setSuccessMessage(`Project "${project.task}" created successfully!`);
        
        // Reset form fields for new projects
        setProjects(prev => ({
          ...prev,
          [teamId]: {
            task: '',
            startDateTime: '',
            endDateTime: '',
            description: '',
            formattedDescription: '',
            priority: 'medium'
          }
        }));
        
        // Refresh projects for this team
        axios.get(`http://localhost:5000/api/projects/${teamId}`)
          .then((projectsResponse) => {
            setTeamProjects(prev => ({
              ...prev,
              [teamId]: projectsResponse.data
            }));
          });
          
        setTimeout(() => setSuccessMessage(null), 3000);
      })
      .catch(error => {
        console.error("Error saving project:", error.response ? error.response.data : error.message);
        setErrors(prev => ({ 
          ...prev, 
          [teamId]: { ...prev[teamId], api: `Failed to save project: ${error.response ? error.response.data.error : error.message}` } 
        }));
      });
  };

  // Confirm action
  const handleConfirm = (teamId) => {
    if (!validateProject(teamId)) return;
    saveProject(teamId);
    setExpandedIndex(null);
  };

  // Toggle project details
  const toggleProjectDetails = (projectId) => {
    if (expandedProjectId === projectId) {
      setExpandedProjectId(null);
    } else {
      setExpandedProjectId(projectId);
    }
  };

  // Determine priority color
  const getPriorityColor = (priority) => {
    switch(priority) {
      case 'high': return 'priority-high';
      case 'medium': return 'priority-medium';
      case 'low': return 'priority-low';
      default: return '';
    }
  };

  return (
    <div className="dashboard">
      <h1>Welcome to WorkFlow Dashboard</h1>
      <h2>Your Role: {userRole}</h2>

      {userRole === 'hr' && (
        <div className="hr-section">
          <button onClick={() => navigate('/hr-reports')}>View Reports</button>
        </div>
      )}

      {successMessage && (
        <div className="success-message">
          {successMessage}
        </div>
      )}

      <div className="stats-container">
        {teams.map(team => (
          <div 
            className={`stat-card ${expandedIndex === team.id ? 'expanded' : ''}`} 
            key={team.id}
          >
            <h3>{team.team_name}</h3>

            {/* Display existing projects */}
            <div className="projects-list">
              {teamProjects[team.id] && teamProjects[team.id].length > 0 ? (
                teamProjects[team.id].map(project => (
                  <div key={project.id} className="project-item">
                    <div 
                      className={`project-header ${getPriorityColor(project.priority)}`}
                      onClick={() => toggleProjectDetails(project.id)}
                    >
                      <div className="project-title">{project.task_name}</div>
                      <div className="project-priority">
                        Priority: {project.priority.charAt(0).toUpperCase() + project.priority.slice(1)}
                      </div>
                    </div>
                    
                    {expandedProjectId === project.id && (
                      <div className="project-details">
                        <div className="project-dates">
                          <div>Start: {formatDateForDisplay(project.start_datetime)}</div>
                          <div>End: {formatDateForDisplay(project.end_datetime)}</div>
                        </div>
                        <div className="project-description">
                          <div dangerouslySetInnerHTML={{ __html: project.description }} />
                        </div>
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <p className="no-projects">No projects assigned yet.</p>
              )}
            </div>

            {userRole !== 'employee' && (
              <>
                <button 
                  className="add-project-btn" 
                  onClick={() => setExpandedIndex(expandedIndex === team.id ? null : team.id)}
                >
                  + Add New Project
                </button>

                {expandedIndex === team.id && (
                  <div className="project-popup">
                    <div className="form-group">
                      <label>Task Name:</label>
                      <input
                        type="text"
                        value={projects[team.id]?.task || ''}
                        onChange={(e) => handleTaskInput(team.id, e.target.value)}
                        placeholder="Enter task name"
                        className={errors[team.id]?.task ? 'error' : ''}
                      />
                      {errors[team.id]?.task && 
                        <span className="error-message">{errors[team.id].task}</span>}
                    </div>

                    <div className="form-group">
                      <label>Priority</label>
                      <select
                        value={projects[team.id]?.priority || 'medium'}
                        onChange={(e) => handlePriorityChange(team.id, e.target.value)}
                        className="priority-select"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Schedule <span className="required">*</span></label>
                      <div className="datetime-picker">
                        <input
                          type="datetime-local"
                          value={projects[team.id]?.startDateTime || ''}
                          onChange={(e) => handleDateChange(team.id, 'startDateTime', e.target.value)}
                          className={errors[team.id]?.startDateTime ? 'error' : ''}
                        />
                        <span>to</span>
                        <input
                          type="datetime-local"
                          value={projects[team.id]?.endDateTime || ''}
                          min={projects[team.id]?.startDateTime}
                          onChange={(e) => handleDateChange(team.id, 'endDateTime', e.target.value)}
                          className={errors[team.id]?.endDateTime ? 'error' : ''}
                        />
                      </div>
                      {errors[team.id]?.dateRange && 
                        <span className="error-message">{errors[team.id].dateRange}</span>}
                    </div>

                    <div className="form-group">
                      <label>Description</label>
                      <div className="rich-text-toolbar">
                        <button onClick={() => formatText(team.id, 'bold')}>B</button>
                        <button onClick={() => formatText(team.id, 'italic')}>I</button>
                        <button onClick={() => formatText(team.id, 'underline')}>U</button>
                      </div>
                      <div
                        ref={el => (descRefs.current[team.id] = el)}
                        className="rich-text-editor"
                        contentEditable
                        onInput={(e) => updateDescription(team.id, e.currentTarget.innerHTML)}
                        dangerouslySetInnerHTML={{ __html: projects[team.id]?.formattedDescription || '' }}
                      />
                    </div>

                    <div className="action-buttons">
                      <button className="confirm-btn" onClick={() => handleConfirm(team.id)}>
                        Confirm
                      </button>
                    </div>
                    
                    {errors[team.id]?.api && 
                      <span className="error-message">{errors[team.id].api}</span>}
                  </div>
                )}
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;