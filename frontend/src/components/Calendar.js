import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import './Calendar.css';

const Calendar = () => {
  const [userId, setUserId] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const navigate = useNavigate();
  const [calendarData, setCalendarData] = useState({ calendar: [], projects: [] });
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [view, setView] = useState('month'); // 'month', 'timeline', or 'list'
  const [selectedProject, setSelectedProject] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    completed: 0,
    upcomingDeadlines: 0,
    byPriority: { high: 0, medium: 0, low: 0 }
  });
  const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api/cal';

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (storedUser) {
      setUserId(storedUser.id);
      setUserRole(storedUser.role);
    } else {
      navigate("/login");
    }
  }, [navigate]);

  // Fetch calendar data when month/year changes or when userId/userRole is available
  useEffect(() => {
    if (userId) {
      fetchCalendarData();
      fetchCalendarStats();
    }
  }, [currentDate, view, userId, userRole]); // Add userId and userRole

  // Helper function to set the proper headers based on userRole
  const getHeaders = () => {
    const headers = {
      'Content-Type': 'application/json'
    };
    
    const storedUser = JSON.parse(localStorage.getItem("user"));
    if (!storedUser) {
      console.error('No user found in localStorage');
      return headers;
    }
    
    // Debug log
    console.log('Current user role:', storedUser.role, 'ID:', storedUser.id);
    
    if (storedUser.role === 'admin') {
      headers.adminid = storedUser.id;
    } else if (storedUser.role === 'hr') {
      headers.hrid = storedUser.id;
    } else {
      headers.userid = storedUser.id;
    }
    
    return headers;
  };

  const fetchCalendarData = async () => {
    // Don't attempt to fetch if userId is not available
    if (!userId) {
      setError('User ID is required');
      setLoading(false);
      return;
    }
    
    setLoading(true);
    try {
      const year = currentDate.getFullYear();
      const month = String(currentDate.getMonth() + 1).padStart(2, '0'); // JavaScript months are 0-indexed
      
      // Get the appropriate headers
      const headers = getHeaders();

      if (view === 'month') {
        const response = await axios.get(
          `${API_BASE_URL}/calendar?year=${year}&month=${month}`, 
          { headers }
        );
        setCalendarData(response.data);
      } else if (view === 'timeline') {
        // For timeline view, get a 3-month window
        const startDate = new Date(year, currentDate.getMonth() - 1, 1);
        const endDate = new Date(year, currentDate.getMonth() + 2, 0);
        
        const response = await axios.get(
          `${API_BASE_URL}/calendar/timeline?start_date=${formatDate(startDate)}&end_date=${formatDate(endDate)}`,
          { headers }
        );
        setCalendarData({ calendar: [], projects: response.data });
      } else if (view === 'list') {
        // For list view, get projects for the current month
        const response = await axios.get(
          `${API_BASE_URL}/calendar?year=${year}&month=${month}`,
          { headers }
        );
        setCalendarData(response.data);
      }
      
      setError(null);
    } catch (err) {
      console.error('Error fetching calendar data:', err);
      
      // Provide more specific error messages based on the HTTP status code
      if (err.response) {
        if (err.response.status === 400) {
          setError('Bad Request: ' + (err.response.data.error || 'User ID may be missing or invalid'));
        } else if (err.response.status === 401) {
          setError('Unauthorized: You don\'t have permission to access this data');
        } else if (err.response.status === 500) {
          setError('Server Error: Please try again later');
        } else {
          setError(`Failed to load calendar data (${err.response.status}): ${err.response.data.error || 'Unknown error'}`);
        }
      } else if (err.request) {
        setError('Network Error: Cannot connect to the server. Please check your connection');
      } else {
        setError('Failed to load calendar data. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchCalendarStats = async () => {
    if (!userId) return;
    
    try {
      const headers = getHeaders();
      console.log('Request headers for stats:', headers); // Debug log
      
      const response = await axios.get(`${API_BASE_URL}/stats`, { 
        headers,
        timeout: 5000 // Add timeout
      });
      
      setStats(response.data);
    } catch (err) {
      console.error('Error fetching calendar stats:', {
        message: err.message,
        response: err.response?.data,
        config: err.config
      });
      
      // Set some default stats to prevent UI breakage
      setStats({
        total: 0,
        active: 0,
        completed: 0,
        upcomingDeadlines: 0,
        byPriority: { high: 0, medium: 0, low: 0 }
      });
    }
  };
  // Rest of the component remains the same
  
  const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const handleViewChange = (newView) => {
    setView(newView);
  };

  const handleProjectClick = (project) => {
    setSelectedProject(project);
  };

  const closeProjectDetails = () => {
    setSelectedProject(null);
  };

  // Get the priority color
  const getPriorityColor = (priority) => {
    switch (priority?.toLowerCase()) {
      case 'high':
        return '#FF5252';
      case 'medium':
        return '#FFA000';
      case 'low':
        return '#4CAF50';
      default:
        return '#2196F3';
    }
  };

  // Get the status color
  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'completed':
        return '#4CAF50';
      case 'active':
        return '#2196F3';
      default:
        return '#9E9E9E';
    }
  };

  // Render calendar month view
  const renderMonthView = () => {
    // Calculate the first day of the month to determine the starting position
    const firstDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const startingDayOfWeek = firstDayOfMonth.getDay(); // 0 = Sunday, 1 = Monday, etc.
    
    // Get the number of days in the month
    const daysInMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
    
    // Create calendar grid cells
    const calendarGrid = [];
    
    // Add header row with weekday names
    const headerRow = (
      <div className="calendar-row header" key="header">
        {weekDays.map(day => (
          <div className="calendar-cell header" key={day}>
            {day}
          </div>
        ))}
      </div>
    );
    calendarGrid.push(headerRow);
    
    // Start building the calendar grid
    let dayCounter = 1;
    let currentRow = [];
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      currentRow.push(<div className="calendar-cell empty" key={`empty-${i}`}></div>);
    }
    
    // Add cells for each day of the month
    while (dayCounter <= daysInMonth) {
      const currentDay = dayCounter;
      const dayData = calendarData.calendar?.find(day => day.dayOfMonth === currentDay);
      const hasProjects = dayData && dayData.projects.length > 0;
      
      currentRow.push(
        <div 
          className={`calendar-cell ${hasProjects ? 'has-projects' : ''} ${
            new Date().getDate() === dayCounter &&
            new Date().getMonth() === currentDate.getMonth() &&
            new Date().getFullYear() === currentDate.getFullYear()
              ? 'today'
              : ''
          }`} 
          key={`day-${dayCounter}`}
        >
          <div className="day-number">{dayCounter}</div>
          {hasProjects && (
            <div className="projects-container">
              {dayData.projects.slice(0, 3).map((project, index) => (
                <div 
                  className="project-indicator" 
                  key={`project-${project.id}-${index}`}
                  style={{ backgroundColor: getPriorityColor(project.priority) }}
                  onClick={() => handleProjectClick(
                    calendarData.projects.find(p => p.id === project.id)
                  )}
                >
                  {project.name.length > 15 
                    ? `${project.name.substring(0, 15)}...` 
                    : project.name
                  }
                </div>
              ))}
              {dayData.projects.length > 3 && (
                <div className="more-projects">+{dayData.projects.length - 3} more</div>
              )}
            </div>
          )}
        </div>
      );
      
      // If we've reached the end of a week or the end of the month, start a new row
      if (currentRow.length === 7 || dayCounter === daysInMonth) {
        // If we're at the end of the month but not the end of the week, add empty cells
        if (dayCounter === daysInMonth && currentRow.length < 7) {
          for (let i = currentRow.length; i < 7; i++) {
            currentRow.push(<div className="calendar-cell empty" key={`empty-end-${i}`}></div>);
          }
        }
        
        calendarGrid.push(
          <div className="calendar-row" key={`row-${dayCounter}`}>
            {currentRow}
          </div>
        );
        
        currentRow = [];
      }
      
      dayCounter++;
    }
    
    return calendarGrid;
  };

  // Render timeline view (Gantt chart style)
  const renderTimelineView = () => {
    if (!calendarData.projects || !Array.isArray(calendarData.projects) || calendarData.projects.length === 0) {
      return <div className="no-data">No projects found in the selected timeframe.</div>;
    }
    
    // Calculate the date range for the timeline
    const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
    const endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 2, 0);
    const daysRange = (endDate - startDate) / (1000 * 60 * 60 * 24);
    
    // Generate date labels for the timeline header
    const dateLabels = [];
    for (let i = 0; i <= daysRange; i += 5) { // Show labels every 5 days
      const date = new Date(startDate);
      date.setDate(date.getDate() + i);
      dateLabels.push({
        date: formatDate(date),
        label: `${date.getDate()}/${date.getMonth() + 1}`
      });
    }
    
    return (
      <div className="timeline-container">
        <div className="timeline-header">
          <div className="timeline-team-column">Team / Project</div>
          <div className="timeline-dates">
            {dateLabels.map(label => (
              <div className="timeline-date-label" key={label.date}>
                {label.label}
              </div>
            ))}
          </div>
        </div>
        
        <div className="timeline-body">
          {calendarData.projects.map((team, teamIndex) => (
            <div key={`team-${team.team_id || teamIndex}`} className="timeline-team">
              <div className="timeline-team-name">{team.team_name || `Team ${teamIndex + 1}`}</div>
              
              <div className="timeline-projects">
                {(team.projects || []).map((project, projectIndex) => {
                  const projectStart = new Date(project.start_datetime);
                  const projectEnd = new Date(project.end_datetime);
                  const startPosition = Math.max(0, (projectStart - startDate) / (1000 * 60 * 60 * 24));
                  const duration = Math.max(1, (projectEnd - projectStart) / (1000 * 60 * 60 * 24));
                  const widthPercentage = (duration / daysRange) * 100;
                  const leftPosition = (startPosition / daysRange) * 100;
                  
                  return (
                    <div className="timeline-project-row" key={`project-${project.id || projectIndex}`}>
                      <div className="timeline-project-name">
                        {project.task_name}
                      </div>
                      <div className="timeline-project-bar-container">
                        <div 
                          className="timeline-project-bar"
                          style={{
                            left: `${leftPosition}%`,
                            width: `${widthPercentage}%`,
                            backgroundColor: getPriorityColor(project.priority)
                          }}
                          onClick={() => handleProjectClick(project)}
                        >
                          <span className="timeline-project-label">
                            {project.task_name}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // Render list view of all projects
  const renderListView = () => {
    const projects = calendarData.projects || [];
    
    if (projects.length === 0) {
      return <div className="no-data">No projects found in the selected timeframe.</div>;
    }
    
    // Sort projects by start date
    const sortedProjects = [...projects].sort((a, b) => {
      const dateA = new Date(a.start_datetime);
      const dateB = new Date(b.start_datetime);
      return dateA - dateB;
    });
    
    return (
      <div className="project-list">
        <table>
          <thead>
            <tr>
              <th>Project</th>
              <th>Team</th>
              <th>Start Date</th>
              <th>End Date</th>
              <th>Priority</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {sortedProjects.map(project => (
              <tr key={project.id} onClick={() => handleProjectClick(project)}>
                <td>{project.task_name}</td>
                <td>{project.team_name}</td>
                <td>{new Date(project.start_datetime).toLocaleDateString()}</td>
                <td>{new Date(project.end_datetime).toLocaleDateString()}</td>
                <td>
                  <span 
                    className="priority-badge"
                    style={{ backgroundColor: getPriorityColor(project.priority) }}
                  >
                    {project.priority}
                  </span>
                </td>
                <td>
                  <span 
                    className="status-badge"
                    style={{ backgroundColor: getStatusColor(project.status) }}
                  >
                    {project.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  // Render project details modal
  const renderProjectDetails = () => {
    if (!selectedProject) return null;
    
    return (
      <div className="project-details-overlay">
        <div className="project-details-modal">
          <div className="project-details-header">
            <h3>{selectedProject.task_name}</h3>
            <button className="close-button" onClick={closeProjectDetails}>×</button>
          </div>
          <div className="project-details-content">
            <div className="detail-row">
              <span className="detail-label">Team:</span>
              <span className="detail-value">{selectedProject.team_name}</span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Duration:</span>
              <span className="detail-value">
                {new Date(selectedProject.start_datetime).toLocaleDateString()} to {new Date(selectedProject.end_datetime).toLocaleDateString()}
              </span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Priority:</span>
              <span 
                className="priority-badge"
                style={{ backgroundColor: getPriorityColor(selectedProject.priority) }}
              >
                {selectedProject.priority}
              </span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Status:</span>
              <span 
                className="status-badge"
                style={{ backgroundColor: getStatusColor(selectedProject.status) }}
              >
                {selectedProject.status}
              </span>
            </div>
            <div className="detail-row">
              <span className="detail-label">Description:</span>
              <div className="detail-description">
                {selectedProject.description || "No description provided."}
              </div>
            </div>
            <div className="detail-row">
              <span className="detail-label">Created By:</span>
              <span className="detail-value">{selectedProject.created_by_name}</span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Render statistics dashboard
  const renderStatistics = () => {
    return (
      <div className="calendar-stats">
        <div className="stat-box">
          <div className="stat-label">Total Projects</div>
          <div className="stat-value">{stats.total}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Active</div>
          <div className="stat-value" style={{ color: '#2196F3' }}>{stats.active}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Completed</div>
          <div className="stat-value" style={{ color: '#4CAF50' }}>{stats.completed}</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">Upcoming Deadlines</div>
          <div className="stat-value" style={{ color: '#FFA000' }}>{stats.upcomingDeadlines}</div>
        </div>
      </div>
    );
  };

  return (
    <div className="project-calendar-container">
      <div className="calendar-header">
        <div className="calendar-title-section">
          <h2>Project Calendar</h2>
          <div className="view-toggle">
            <button 
              className={`view-button ${view === 'month' ? 'active' : ''}`}
              onClick={() => handleViewChange('month')}
            >
              Month
            </button>
            <button 
              className={`view-button ${view === 'timeline' ? 'active' : ''}`}
              onClick={() => handleViewChange('timeline')}
            >
              Timeline
            </button>
            <button 
              className={`view-button ${view === 'list' ? 'active' : ''}`}
              onClick={() => handleViewChange('list')}
            >
              List
            </button>
          </div>
        </div>
        
        <div className="calendar-nav">
          <button className="nav-button" onClick={handlePrevMonth}>
            &lt; Prev
          </button>
          <h3 className="current-month">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h3>
          <button className="nav-button" onClick={handleNextMonth}>
            Next &gt;
          </button>
        </div>
      </div>
      
      {renderStatistics()}
      
      {loading ? (
        <div className="loading">Loading calendar data...</div>
      ) : error ? (
        <div className="error-message">{error}</div>
      ) : (
        <div className="calendar-content">
          {view === 'month' && renderMonthView()}
          {view === 'timeline' && renderTimelineView()}
          {view === 'list' && renderListView()}
        </div>
      )}
      
      {selectedProject && renderProjectDetails()}
    </div>
  );
};

export default Calendar;