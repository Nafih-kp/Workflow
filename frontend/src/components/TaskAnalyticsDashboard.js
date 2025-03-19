import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, 
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, Cell 
} from 'recharts';

// Colors for charts
const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8'];
const PRIORITY_COLORS = {
  high: '#FF8042',
  medium: '#FFBB28',
  low: '#00C49F'
};

const TaskAnalyticsDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [analytics, setAnalytics] = useState({
    overallStats: {},
    teamStats: [],
    timeline: [],
    priorityStats: [],
    durationStats: []
  });
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [teamAnalytics, setTeamAnalytics] = useState(null);
  const [timelinePeriod, setTimelinePeriod] = useState('month');

  // Get user ID from auth context or localStorage
  const storedUser = JSON.parse(localStorage.getItem("user")) || {};
  const userId = storedUser.id || '';

  // Create axios instance with default headers
  const api = axios.create({
    headers: {
      'userid': userId
    }
  });

  // Fetch dashboard analytics
  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await api.get('/api/analytics/dashboard');
        setAnalytics(response.data);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching analytics:', error);
        setError(error.response?.data?.error || 'Failed to load analytics data');
        setLoading(false);
      }
    };

    if (userId) {
      fetchAnalytics();
    } else {
      setError('User authentication required');
      setLoading(false);
    }
  }, [userId]);

  // Fetch team-specific analytics when a team is selected
  useEffect(() => {
    const fetchTeamAnalytics = async () => {
      if (!selectedTeam || !userId) return;
      
      try {
        setError(null);
        const response = await api.get(`/api/analytics/team/${selectedTeam}`);
        setTeamAnalytics(response.data);
      } catch (error) {
        console.error('Error fetching team analytics:', error);
        setError(error.response?.data?.error || 'Failed to load team analytics');
        // Don't reset the team analytics on error
      }
    };

    fetchTeamAnalytics();
  }, [selectedTeam, userId]);

  // Fetch timeline data with different periods
  useEffect(() => {
    const fetchTimelineData = async () => {
      if (!userId) return;
      
      try {
        setError(null);
        const response = await api.get(`/api/analytics/timeline?period=${timelinePeriod}&count=6`);
        setAnalytics(prev => ({ ...prev, timeline: response.data }));
      } catch (error) {
        console.error('Error fetching timeline data:', error);
        setError(error.response?.data?.error || 'Failed to load timeline data');
      }
    };

    fetchTimelineData();
  }, [timelinePeriod, userId]);

  if (loading) {
    return <div className="loading">Loading analytics data...</div>;
  }

  if (error) {
    return <div className="error-message">Error: {error}</div>;
  }

  // Ensure we have data before rendering
  const hasOverallData = analytics.overallStats && Object.keys(analytics.overallStats).length > 0;
  const hasTeamData = Array.isArray(analytics.teamStats) && analytics.teamStats.length > 0;
  const hasTimelineData = Array.isArray(analytics.timeline) && analytics.timeline.length > 0;
  const hasPriorityData = Array.isArray(analytics.priorityStats) && analytics.priorityStats.length > 0;
  const hasDurationData = Array.isArray(analytics.durationStats) && analytics.durationStats.length > 0;

  return (
    <div className="analytics-dashboard">
      <h1>Project Analytics Dashboard</h1>
      
      {/* Overall Statistics */}
      {hasOverallData && (
        <div className="stat-cards">
          <div className="stat-card">
            <h3>Total Projects</h3>
            <p className="stat-value">{analytics.overallStats.total_projects || 0}</p>
          </div>
          <div className="stat-card">
            <h3>Completed Projects</h3>
            <p className="stat-value">{analytics.overallStats.completed_projects || 0}</p>
          </div>
          <div className="stat-card">
            <h3>Active Projects</h3>
            <p className="stat-value">{analytics.overallStats.active_projects || 0}</p>
          </div>
          <div className="stat-card">
            <h3>Completion Rate</h3>
            <p className="stat-value">{analytics.overallStats.completion_rate || 0}%</p>
          </div>
        </div>
      )}

      {/* Team Selector */}
      {hasTeamData && (
        <div className="team-selector">
          <h2>Team Performance</h2>
          <select 
            onChange={(e) => setSelectedTeam(e.target.value)}
            value={selectedTeam || ''}
          >
            <option value="">All Teams</option>
            {analytics.teamStats.map(team => (
              <option key={team.team_id} value={team.team_id}>
                {team.team_name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Team Stats Chart */}
      {hasTeamData && (
        <div className="chart-container">
          <h3>Team Completion Stats</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analytics.teamStats}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="team_name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="completed_projects" name="Completed" fill="#0088FE" />
              <Bar dataKey="total_projects" name="Total" fill="#FFBB28" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Completion Timeline */}
      {hasTimelineData && (
        <div className="chart-container">
          <div className="chart-header">
            <h3>Completion Timeline</h3>
            <div className="period-selector">
              <button 
                className={timelinePeriod === 'month' ? 'active' : ''} 
                onClick={() => setTimelinePeriod('month')}
              >
                Monthly
              </button>
              <button 
                className={timelinePeriod === 'week' ? 'active' : ''} 
                onClick={() => setTimelinePeriod('week')}
              >
                Weekly
              </button>
              <button 
                className={timelinePeriod === 'day' ? 'active' : ''} 
                onClick={() => setTimelinePeriod('day')}
              >
                Daily
              </button>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={analytics.timeline}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="time_period" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="completed_count" 
                name="Completed Projects" 
                stroke="#0088FE" 
                activeDot={{ r: 8 }} 
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Priority & Duration Distribution */}
      {hasPriorityData && hasDurationData && (
        <div className="charts-row">
          <div className="chart-container half-width">
            <h3>Projects by Priority</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={analytics.priorityStats}
                  dataKey="total_projects"
                  nameKey="priority"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  {analytics.priorityStats.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={PRIORITY_COLORS[entry.priority] || COLORS[index % COLORS.length]} 
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          
          <div className="chart-container half-width">
            <h3>Projects by Duration</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={analytics.durationStats}
                  dataKey="total_projects"
                  nameKey="duration_bucket"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  {analytics.durationStats.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Team-specific analytics if a team is selected */}
      {teamAnalytics && (
        <div className="team-specific-analytics">
          <h2>Team Analytics Details</h2>
          
          <div className="stat-cards">
            <div className="stat-card">
              <h3>Team Completion Rate</h3>
              <p className="stat-value">{teamAnalytics.teamStats.completion_rate || 0}%</p>
            </div>
            <div className="stat-card">
              <h3>Avg Duration</h3>
              <p className="stat-value">{Math.round(teamAnalytics.teamStats.avg_duration_days || 0)} days</p>
            </div>
          </div>
          
          {teamAnalytics.completionTrend?.length > 0 && (
            <div className="chart-container">
              <h3>Team Completion Trend</h3>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={teamAnalytics.completionTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="completed_count" 
                    name="Completed" 
                    stroke="#8884d8" 
                    activeDot={{ r: 8 }} 
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          
          {teamAnalytics.memberPerformance?.length > 0 && (
            <div className="chart-container">
              <h3>Member Performance</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={teamAnalytics.memberPerformance}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="user_name" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="assigned_projects" name="Assigned" fill="#FFBB28" />
                  <Bar dataKey="completed_projects" name="Completed" fill="#00C49F" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TaskAnalyticsDashboard;