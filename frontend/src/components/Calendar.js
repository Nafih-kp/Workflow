import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Calendar.css'; // We'll create this basic CSS file

function BasicProjectCalendar() {
  const [projects, setProjects] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Get user ID from local storage
    const user = JSON.parse(localStorage.getItem('user'));
    
    if (!user) {
      setError("User ID not found. Please log in again.");
      setLoading(false);
      return;
    }
    const userId = user.id;
    // Set up axios headers for all requests
    const headers = { userid: userId };
    
    // Fetch teams first
    axios.get("http://localhost:5000/api/dash/teams", { headers })
      .then(response => {
        setTeams(response.data);
        return response.data;
      })
      .then(teamsData => {
        // Fetch projects for each team
        const projectPromises = teamsData.map(team => 
          axios.get(`http://localhost:5000/api/dash/projects/${team.id}`, { headers })
            .then(response => ({ 
              teamId: team.id, 
              teamName: team.name, 
              projects: response.data 
            }))
            .catch(err => {
              console.error(`Error fetching projects for team ${team.id}:`, err);
              return { teamId: team.id, teamName: team.name, projects: [] };
            })
        );
        
        return Promise.all(projectPromises);
      })
      .then(teamProjectsData => {
        // Combine all projects with team information
        let allProjects = [];
        teamProjectsData.forEach(teamData => {
          if (teamData && teamData.projects && Array.isArray(teamData.projects)) {
            const teamProjects = teamData.projects.map(project => ({
              ...project,
              teamName: teamData.teamName,
              startDate: new Date(project.start_datetime),
              endDate: new Date(project.end_datetime)
            }));
            allProjects = [...allProjects, ...teamProjects];
          }
        });
        
        setProjects(allProjects);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error fetching data:", err);
        setError(`Failed to load projects: ${err.message}`);
        setLoading(false);
      });
  }, []);

  // Get priority color
  const getPriorityColor = (priority) => {
    switch(priority) {
      case 'high': return '#ffcccc'; // light red
      case 'medium': return '#ffffcc'; // light yellow
      case 'low': return '#ccffcc'; // light green
      default: return '#e6f2ff'; // light blue
    }
  };

  // Get month name
  const getMonthName = (date) => {
    return new Date(date).toLocaleString('default', { month: 'long' });
  };

  // Group projects by month
  const groupByMonth = (projects) => {
    const grouped = {};
    
    projects.forEach(project => {
      const startMonth = getMonthName(project.startDate);
      const endMonth = getMonthName(project.endDate);
      
      // Add to start month
      if (!grouped[startMonth]) {
        grouped[startMonth] = [];
      }
      grouped[startMonth].push(project);
      
      // If project spans multiple months, add to those months too
      if (startMonth !== endMonth) {
        if (!grouped[endMonth]) {
          grouped[endMonth] = [];
        }
        if (!grouped[endMonth].find(p => p.id === project.id)) {
          grouped[endMonth].push(project);
        }
      }
    });
    
    return grouped;
  };

  // Format date
  const formatDate = (date) => {
    return new Date(date).toLocaleDateString();
  };

  if (loading) return <div>Loading projects...</div>;
  if (error) return <div className="error-message">{error}</div>;
  if (projects.length === 0) return <div>No projects found.</div>;

  const projectsByMonth = groupByMonth(projects);
  
  return (
    <div className="calendar-container">
      <h1>Project Calendar</h1>
      
      {Object.keys(projectsByMonth).map(month => (
        <div key={month} className="month-section">
          <h2>{month}</h2>
          <div className="project-list">
            {projectsByMonth[month].map(project => (
              <div 
                key={project.id} 
                className="project-card"
                style={{ 
                  backgroundColor: getPriorityColor(project.priority),
                  textDecoration: project.status === 'completed' ? 'line-through' : 'none'
                }}
              >
                <h3>{project.task_name}</h3>
                <p><strong>Team:</strong> {project.teamName}</p>
                <p><strong>Duration:</strong> {formatDate(project.startDate)} - {formatDate(project.endDate)}</p>
                <p><strong>Priority:</strong> {project.priority}</p>
                <p><strong>Status:</strong> {project.status}</p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default BasicProjectCalendar;