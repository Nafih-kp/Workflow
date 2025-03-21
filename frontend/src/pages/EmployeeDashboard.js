import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import '../components/Dashboard.css';

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const [userRole, setUserRole] = useState(null);
  const [userId, setUserId] = useState(null);
  const [teams, setTeams] = useState([]);
  const [teamProjects, setTeamProjects] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [expandedProjectId, setExpandedProjectId] = useState(null);
  const [errors, setErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState(null);

  // Fetch user role from localStorage
  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user'));
    if (userData?.role) {
      setUserRole(userData.role);
      setUserId(userData.id);
    } else {
      navigate('/login');
    }
  }, [navigate]);

  // Fetch teams and projects
  useEffect(() => {
    if (!userId) return;
    
    const fetchTeamsAndProjects = async () => {
      try {
        const headers = { userid: userId };
        
        // Fetch teams the employee is part of
        const teamsResponse = await axios.get("http://localhost:5000/api/dash/teams", { headers });
        setTeams(teamsResponse.data);

        // Fetch projects for each team
        const projectsResponses = await Promise.all(
          teamsResponse.data.map(team => 
            axios.get(`http://localhost:5000/api/dash/projects/${team.id}`, { headers })
          )
        );
        
        const projectsData = teamsResponse.data.reduce((acc, team, index) => ({
          ...acc,
          [team.id]: projectsResponses[index].data
        }), {});
        setTeamProjects(projectsData);
      } catch (error) {
        console.error("Error fetching teams and projects:", error);
      }
    };

    fetchTeamsAndProjects();
    fetchNotifications();
  }, [userId]);

  const fetchNotifications = async () => {
    try {
      const headers = { userid: userId };
      const response = await axios.get("http://localhost:5000/api/dash/notifications", { headers });
      setNotifications(response.data);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  const formatDateForDisplay = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const markProjectComplete = (projectId, teamId) => {
    const headers = { userid: userId };
    
    axios.put(`http://localhost:5000/api/dash/projects/${projectId}/complete`, {}, { headers })
      .then(response => {
        if (response.data.notificationId) {
          setSuccessMessage("Project completion request submitted successfully!");
        } else {
          setSuccessMessage("Project marked as complete successfully!");
        }
        
        // Refresh projects for this team
        axios.get(`http://localhost:5000/api/dash/projects/${teamId}`, { headers })
          .then((projectsResponse) => {
            setTeamProjects(prev => ({
              ...prev,
              [teamId]: projectsResponse.data
            }));
          });
          
        setTimeout(() => setSuccessMessage(null), 3000);
      })
      .catch(error => {
        console.error("Error marking project complete:", error);
        setErrors(prev => ({ 
          ...prev, 
          api: `Failed to mark project as complete: ${error.response ? error.response.data.error : error.message}`
        }));
        setTimeout(() => setErrors(prev => ({ ...prev, api: null })), 3000);
      });
  };

  const toggleProjectDetails = (projectId) => {
    setExpandedProjectId(prev => prev === projectId ? null : projectId);
  };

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
      <h1>Employee Dashboard</h1>
      <h2>Your Role: {userRole}</h2>
      
      {successMessage && (
        <div className="success-message">
          {successMessage}
        </div>
      )}

      {errors.api && (
        <div className="error-message global-error">
          {errors.api}
        </div>
      )}

      <h3>Your Assigned Teams</h3>
      {teams.length === 0 ? (
        <div className="no-teams-message">
          <p>No team assignments found</p>
        </div>
      ) : (
        <div className="stats-container">
          {teams.map(team => (
            <div className="stat-card" key={team.id}>
              <h3>{team.team_name}</h3>
              <p>Team Lead: {team.teamLeadName || 'Not assigned'}</p>

              <div className="projects-list">
                {teamProjects[team.id] && teamProjects[team.id].length > 0 ? (
                  teamProjects[team.id].map(project => (
                    <div key={project.id} className={`project-item ${project.status === 'completed' ? 'completed-project' : ''}`}>
                      <div 
                        className={`project-header ${getPriorityColor(project.priority)}`}
                        onClick={() => toggleProjectDetails(project.id)}
                      >
                        <div className="project-title">
                          {project.task_name}
                          {project.status === 'completed' && <span className="completed-tag">✓ Completed</span>}
                        </div>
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
                          <div className="project-actions">
                            {project.status !== 'completed' && (
                              <button 
                                className="complete-project-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  markProjectComplete(project.id, team.id);
                                }}
                              >
                                Mark Complete
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="no-projects">No projects assigned</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default EmployeeDashboard;