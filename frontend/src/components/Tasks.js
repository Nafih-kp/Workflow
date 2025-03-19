import React, { useState, useEffect } from 'react';
import axios from 'axios';
import TaskAnalyticsDashboard from './TaskAnalyticsDashboard';
import './TaskAnalyticsStyles.css';

const Task = () => {
  const [teams, setTeams] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState('');
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newProject, setNewProject] = useState({
    task: '',
    startDateTime: '',
    endDateTime: '',
    description: '',
    priority: 'medium'
  });
  
  // Get user info from localStorage or context
  const userId = localStorage.getItem('userId') || '';
  const userRole = localStorage.getItem('userRole') || 'employee';
  
  // Fetch teams data
  useEffect(() => {
    const fetchTeams = async () => {
      try {
        const headers = {};
        
        // Set appropriate role header
        if (userRole === 'admin') {
          headers.adminid = userId;
        } else if (userRole === 'hr') {
          headers.hrid = userId;
        } else {
          headers.employeeid = userId;
        }
        
        const response = await axios.get('/api/teams', { headers });
        setTeams(response.data);
        
        // Auto-select first team if available
        if (response.data.length > 0 && !selectedTeam) {
          setSelectedTeam(response.data[0].id);
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Error fetching teams:', error);
        setLoading(false);
      }
    };
    
    fetchTeams();
  }, [userId, userRole]);
  
  // Fetch projects for selected team
  useEffect(() => {
    const fetchProjects = async () => {
      if (!selectedTeam) return;
      
      try {
        setLoading(true);
        const response = await axios.get(`/api/projects/${selectedTeam}`, {
          headers: { 'userid': userId }
        });
        setProjects(response.data);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching projects:', error);
        setLoading(false);
      }
    };
    
    fetchProjects();
  }, [selectedTeam, userId]);
  
  // Handle team change
  const handleTeamChange = (e) => {
    setSelectedTeam(e.target.value);
  };
  
  // Handle marking project as complete
  const handleMarkComplete = async (projectId) => {
    try {
      const response = await axios.put(`/api/projects/${projectId}/complete`, {}, {
        headers: { 'userid': userId }
      });
      
      // Refresh projects list
      const updatedProjects = projects.map(project => 
        project.id === projectId 
          ? { ...project, status: 'completed', completed_date: new Date().toISOString() } 
          : project
      );
      
      setProjects(updatedProjects);
      alert(response.data.message);
    } catch (error) {
      console.error('Error marking project as complete:', error);
      alert(error.response?.data?.error || 'Failed to mark project as complete');
    }
  };
  
  // Handle delete project
  const handleDeleteProject = async (projectId) => {
    if (!window.confirm('Are you sure you want to delete this project?')) {
      return;
    }
    
    try {
      await axios.delete(`/api/projects/${projectId}`, {
        headers: { 'userid': userId }
      });
      
      // Remove project from list
      setProjects(projects.filter(project => project.id !== projectId));
      alert('Project deleted successfully');
    } catch (error) {
      console.error('Error deleting project:', error);
      alert(error.response?.data?.error || 'Failed to delete project');
    }
  };
  
  // Handle input change for new project
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewProject({
      ...newProject,
      [name]: value
    });
  };
  
  // Handle create project
  const handleCreateProject = async (e) => {
    e.preventDefault();
    
    try {
      const projectData = {
        ...newProject,
        teamId: selectedTeam
      };
      
      const response = await axios.post('/api/projects', projectData, {
        headers: { 'userid': userId }
      });
      
      // Add new project to list
      const createdProject = {
        id: response.data.id,
        team_id: selectedTeam,
        task_name: newProject.task,
        start_datetime: newProject.startDateTime,
        end_datetime: newProject.endDateTime,
        description: newProject.description,
        priority: newProject.priority,
        status: 'active',
        created_by: userId
      };
      
      setProjects([...projects, createdProject]);
      setCreateModalOpen(false);
      
      // Reset form
      setNewProject({
        task: '',
        startDateTime: '',
        endDateTime: '',
        description: '',
        priority: 'medium'
      });
      
      alert('Project created successfully');
    } catch (error) {
      console.error('Error creating project:', error);
      alert(error.response?.data?.error || 'Failed to create project');
    }
  };
  
  // Format date for display
  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };
  
  // Calculate days remaining
  const calculateDaysRemaining = (endDate) => {
    const end = new Date(endDate);
    const today = new Date();
    const timeDiff = end - today;
    const daysRemaining = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
    return daysRemaining;
  };
  
  // Toggle between tasks view and analytics view
  const toggleView = () => {
    setShowAnalytics(!showAnalytics);
  };
  
  if (loading && teams.length === 0) {
    return <div className="loading-spinner">Loading...</div>;
  }
  
  return (
    <div className="task-container">
      <div className="task-header">
        <h1>Task Management</h1>
        <div className="view-toggle">
          <button 
            className={!showAnalytics ? 'active' : ''} 
            onClick={() => setShowAnalytics(false)}
          >
            Tasks
          </button>
          <button 
            className={showAnalytics ? 'active' : ''} 
            onClick={() => setShowAnalytics(true)}
          >
            Analytics
          </button>
        </div>
      </div>
      
      {showAnalytics ? (
        <TaskAnalyticsDashboard />
      ) : (
        <>
          <div className="controls">
            <div className="team-selector">
              <label>Select Team:</label>
              <select value={selectedTeam} onChange={handleTeamChange}>
                <option value="">Select a team</option>
                {teams.map(team => (
                  <option key={team.id} value={team.id}>{team.name}</option>
                ))}
              </select>
            </div>
            
            <button 
              className="create-button" 
              onClick={() => setCreateModalOpen(true)}
              disabled={!selectedTeam}
            >
              Create New Task
            </button>
          </div>
          
          {loading ? (
            <div className="loading-spinner">Loading projects...</div>
          ) : (
            <div className="projects-list">
              {projects.length === 0 ? (
                <div className="no-projects">
                  No projects found for this team. Create a new one to get started.
                </div>
              ) : (
                <table className="projects-table">
                  <thead>
                    <tr>
                      <th>Task</th>
                      <th>Timeline</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects.map(project => (
                      <tr key={project.id} className={project.status === 'completed' ? 'completed' : ''}>
                        <td className="task-cell">
                          <div className="task-name">{project.task_name}</div>
                          {project.description && (
                            <div className="task-description">{project.description}</div>
                          )}
                        </td>
                        <td>
                          <div>Start: {formatDate(project.start_datetime)}</div>
                          <div>End: {formatDate(project.end_datetime)}</div>
                          {project.status !== 'completed' && (
                            <div className={`days-remaining ${calculateDaysRemaining(project.end_datetime) < 0 ? 'overdue' : ''}`}>
                              {calculateDaysRemaining(project.end_datetime) < 0 
                                ? `Overdue by ${Math.abs(calculateDaysRemaining(project.end_datetime))} days` 
                                : `${calculateDaysRemaining(project.end_datetime)} days remaining`}
                            </div>
                          )}
                        </td>
                        <td>
                          <span className={`priority-badge ${project.priority}`}>
                            {project.priority}
                          </span>
                        </td>
                        <td>
                          <span className={`status-badge ${project.status}`}>
                            {project.status}
                          </span>
                          {project.completed_date && (
                            <div className="completed-date">
                              Completed on {formatDate(project.completed_date)}
                            </div>
                          )}
                        </td>
                        <td>
                          {project.status !== 'completed' && (
                            <button 
                              className="complete-button"
                              onClick={() => handleMarkComplete(project.id)}
                            >
                              Mark Complete
                            </button>
                          )}
                          <button 
                            className="delete-button"
                            onClick={() => handleDeleteProject(project.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
          
          {/* Create Project Modal */}
          {createModalOpen && (
            <div className="modal-overlay">
              <div className="modal">
                <div className="modal-header">
                  <h2>Create New Task</h2>
                  <button className="close-button" onClick={() => setCreateModalOpen(false)}>×</button>
                </div>
                <form onSubmit={handleCreateProject}>
                  <div className="form-group">
                    <label>Task Name:</label>
                    <input
                      type="text"
                      name="task"
                      value={newProject.task}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Start Date:</label>
                    <input
                      type="datetime-local"
                      name="startDateTime"
                      value={newProject.startDateTime}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>End Date:</label>
                    <input
                      type="datetime-local"
                      name="endDateTime"
                      value={newProject.endDateTime}
                      onChange={handleInputChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label>Description:</label>
                    <textarea
                      name="description"
                      value={newProject.description}
                      onChange={handleInputChange}
                      rows="3"
                    ></textarea>
                  </div>
                  <div className="form-group">
                    <label>Priority:</label>
                    <select
                      name="priority"
                      value={newProject.priority}
                      onChange={handleInputChange}
                    >
                      <option value="high">High</option>
                      <option value="medium">Medium</option>
                      <option value="low">Low</option>
                    </select>
                  </div>
                  <div className="form-actions">
                    <button type="button" onClick={() => setCreateModalOpen(false)}>Cancel</button>
                    <button type="submit" className="primary">Create Task</button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Task;