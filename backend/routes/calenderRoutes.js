require("dotenv").config();
const express = require("express");
const router = express.Router();
const mysql = require("mysql2");

router.use(express.json());

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Helper function to get user ID from request headers
const getUserId = (req) => {
  // Check headers in a case-insensitive way
  const headers = req.headers;
  const userId = headers['adminid'] || headers['hrid'] || headers['userid'] ||
                 headers['adminId'] || headers['hrId'] || headers['userId'];
  
  if (!userId) {
    console.error('No user ID found in headers:', headers);
  }
  
  return userId;
};

// API to fetch calendar data for a specific month/year
router.get("/calendar", async (req, res) => {
  try {
    const userId = getUserId(req);
    console.log("User ID:", userId);
    
    if (!userId) {
      return res.status(400).json({ error: "User ID required" });
    }
    
    const { year, month } = req.query;

    if (!year || !month) {
      return res.status(400).json({ error: "Year and month parameters are required" });
    }
  
  // Get the first and last day of the specified month
  const monthStr = String(month).padStart(2, '0');
  const startDate = `${year}-${monthStr}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const endDate = `${year}-${month.padStart(2, '0')}-${lastDay}`;
  
  // Query to get all projects for user's teams within the date range
  const projectsQuery = `
    SELECT p.*, t.name AS team_name, u.name AS created_by_name
    FROM projects p
    JOIN teams t ON p.team_id = t.id
    JOIN users u ON p.created_by = u.id
    WHERE (
      t.created_by = ? 
      OR FIND_IN_SET(?, t.members) > 0 
      OR t.team_lead = ?
    )
    AND (
      (p.start_datetime BETWEEN ? AND ?) 
      OR (p.end_datetime BETWEEN ? AND ?) 
      OR (p.start_datetime <= ? AND p.end_datetime >= ?)
    )
    ORDER BY p.start_datetime
  `;
  
  db.query(
    projectsQuery, 
    [userId, userId, userId, startDate, endDate, startDate, endDate, startDate, endDate],
    (err, projects) => {
      if (err) {
        console.error("Database error:", err);
        return res.status(500).json({ error: err.message });
      }
      
      // Build a calendar structure with days of the month
      const daysInMonth = new Date(year, month, 0).getDate();
      const calendar = [];
      
      for (let day = 1; day <= daysInMonth; day++) {
        const currentDate = `${year}-${month.padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayProjects = projects.filter(project => {
          const projectStart = new Date(project.start_datetime);
          const projectEnd = new Date(project.end_datetime);
          const dayDate = new Date(currentDate);
          
          // Check if the current day falls within project dates
          return (dayDate >= projectStart && dayDate <= projectEnd);
        });
        
        calendar.push({
          date: currentDate,
          dayOfMonth: day,
          projects: dayProjects.map(project => ({
            id: project.id,
            name: project.task_name,
            priority: project.priority,
            status: project.status
          }))
        });
      }
      
      res.json({
        calendar,
        projects
      });
    }
  );
} catch (err) {
  console.error("Full error:", err);
  res.status(500).json({ 
    error: "Internal server error",
    details: err.message 
  });
}
});

// API to fetch timeline data for a date range
router.get("/calendar/timeline", (req, res) => {
  const userId = getUserId(req);
  const { start_date, end_date } = req.query;
  
  if (!userId) {
    return res.status(400).json({ error: "User ID required" });
  }
  
  if (!start_date || !end_date) {
    return res.status(400).json({ error: "Date range parameters are required" });
  }
  
  // Query to get all projects for user's teams within the date range
  const projectsQuery = `
    SELECT p.*, t.id AS team_id, t.name AS team_name, u.name AS created_by_name
    FROM projects p
    JOIN teams t ON p.team_id = t.id
    JOIN users u ON p.created_by = u.id
    WHERE (
      t.created_by = ? 
      OR FIND_IN_SET(?, t.members) > 0 
      OR t.team_lead = ?
    )
    AND (
      (p.start_datetime BETWEEN ? AND ?) 
      OR (p.end_datetime BETWEEN ? AND ?) 
      OR (p.start_datetime <= ? AND p.end_datetime >= ?)
    )
    ORDER BY t.id, p.start_datetime
  `;
  
  db.query(
    projectsQuery, 
    [userId, userId, userId, start_date, end_date, start_date, end_date, start_date, end_date],
    (err, projects) => {
      if (err) {
        console.error("Database error:", err);
        return res.status(500).json({ error: err.message });
      }
      
      // Group projects by teams for timeline view
      const teamMap = {};
      
      projects.forEach(project => {
        if (!teamMap[project.team_id]) {
          teamMap[project.team_id] = {
            team_id: project.team_id,
            team_name: project.team_name,
            projects: []
          };
        }
        
        teamMap[project.team_id].projects.push(project);
      });
      
      // Convert map to array
      const teamProjects = Object.values(teamMap);
      
      res.json(teamProjects);
    }
  );
});

// API to fetch calendar statistics
// Update the stats endpoint with better error handling
router.get("/stats", (req, res) => {
  try {
    const userId = getUserId(req);
    console.log('User ID for stats:', userId); // Debug log
    
    if (!userId) {
      console.error('No user ID found in headers');
      return res.status(400).json({ 
        error: "User ID required",
        details: "Make sure to include user ID in headers (adminid, hrid, or userid)"
      });
    }
    
    const currentDate = new Date();
    const nextWeekDate = new Date();
    nextWeekDate.setDate(currentDate.getDate() + 7);
    
    const statsQuery = `
      SELECT 
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
        SUM(CASE WHEN priority = 'high' THEN 1 ELSE 0 END) AS high_priority,
        SUM(CASE WHEN priority = 'medium' THEN 1 ELSE 0 END) AS medium_priority,
        SUM(CASE WHEN priority = 'low' THEN 1 ELSE 0 END) AS low_priority,
        SUM(CASE WHEN end_datetime BETWEEN ? AND ? AND status = 'active' THEN 1 ELSE 0 END) AS upcoming_deadlines
      FROM projects p
      JOIN teams t ON p.team_id = t.id
      WHERE 
        (t.created_by = ? OR FIND_IN_SET(?, t.members) > 0 OR t.team_lead = ?)
    `;
    
    db.query(
      statsQuery,
      [
        currentDate.toISOString().split('T')[0], 
        nextWeekDate.toISOString().split('T')[0],
        userId, 
        userId, 
        userId
      ],
      (err, result) => {
        if (err) {
          console.error("Database error in stats endpoint:", err);
          return res.status(500).json({ 
            error: "Database error",
            details: err.message,
            query: statsQuery,
            params: [userId, userId, userId]
          });
        }
        
        const stats = result[0] || {};
        res.json({
          total: stats.total || 0,
          active: stats.active || 0,
          completed: stats.completed || 0,
          upcomingDeadlines: stats.upcoming_deadlines || 0,
          byPriority: {
            high: stats.high_priority || 0,
            medium: stats.medium_priority || 0,
            low: stats.low_priority || 0
          }
        });
      }
    );
  } catch (err) {
    console.error("Unexpected error in stats endpoint:", err);
    res.status(500).json({ 
      error: "Internal server error",
      details: err.message,
      stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }
});

// API to get project details for a specific project
router.get("/project/:projectId", (req, res) => {
  const userId = getUserId(req);
  const { projectId } = req.params;
  
  if (!userId) {
    return res.status(400).json({ error: "User ID required" });
  }
  
  const projectQuery = `
  SELECT p.*, t.name AS team_name, u.name AS created_by_name
  FROM projects p
  JOIN teams t ON p.team_id = t.id
  JOIN users u ON p.created_by = u.id
  WHERE p.id = ?
  AND (
    t.created_by = ? 
    OR FIND_IN_SET(?, t.members) > 0 
    OR t.team_lead = ?
  )
`;
  
  db.query(
    projectQuery,
    [projectId, userId, userId, userId],
    (err, result) => {
      if (err) {
        console.error("Database error:", err);
        return res.status(500).json({ error: err.message });
      }
      
      if (result.length === 0) {
        return res.status(404).json({ error: "Project not found" });
      }
      
      res.json(result[0]);
    }
  );
});

module.exports = router;