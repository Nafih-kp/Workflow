require("dotenv").config();
const express = require("express");
const router = express.Router();
const mysql = require("mysql2/promise"); // Using promise-based version for cleaner async code

// Database connection pool
const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 100,
  queueLimit: 0
});

// Get overall project completion statistics
router.get("/overall", async (req, res) => {
  try {
    const [results] = await pool.query(`
      SELECT 
        COUNT(*) AS total_projects,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_projects,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_projects,
        ROUND((SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) / COUNT(*)) * 100, 2) AS completion_rate,
        AVG(TIMESTAMPDIFF(DAY, start_datetime, IFNULL(completed_date, NOW()))) AS avg_duration_days
      FROM projects
    `);
    
    res.json(results[0]);
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get completion statistics by team
router.get("/by-team", async (req, res) => {
  try {
    const [results] = await pool.query(`
      SELECT 
        t.id AS team_id,
        t.name AS team_name,
        COUNT(p.id) AS total_projects,
        SUM(CASE WHEN p.status = 'completed' THEN 1 ELSE 0 END) AS completed_projects,
        ROUND((SUM(CASE WHEN p.status = 'completed' THEN 1 ELSE 0 END) / COUNT(p.id)) * 100, 2) AS completion_rate,
        AVG(TIMESTAMPDIFF(DAY, p.start_datetime, IFNULL(p.completed_date, NOW()))) AS avg_duration_days
      FROM teams t
      LEFT JOIN projects p ON t.id = p.team_id
      GROUP BY t.id
      ORDER BY completion_rate DESC
    `);
    
    res.json(results);
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get completion timeline data (projects completed over time)
router.get("/timeline", async (req, res) => {
  const { period = 'month', count = 6 } = req.query;
  
  let timeFormat, groupBy;
  if (period === 'day') {
    timeFormat = '%Y-%m-%d';
    groupBy = 'DAY';
  } else if (period === 'week') {
    timeFormat = '%Y-%u';
    groupBy = 'WEEK';
  } else if (period === 'month') {
    timeFormat = '%Y-%m';
    groupBy = 'MONTH';
  } else {
    return res.status(400).json({ error: "Invalid period. Use 'day', 'week', or 'month'" });
  }
  
  try {
    const [results] = await pool.query(`
      SELECT 
        DATE_FORMAT(completed_date, ?) AS time_period,
        COUNT(*) AS completed_count
      FROM projects
      WHERE status = 'completed'
      AND completed_date IS NOT NULL
      AND completed_date >= DATE_SUB(CURDATE(), INTERVAL ? ${groupBy})
      GROUP BY time_period
      ORDER BY MIN(completed_date)
    `, [timeFormat, count]);
    
    res.json(results);
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get project completion by priority
router.get("/by-priority", async (req, res) => {
  try {
    const [results] = await pool.query(`
      SELECT 
        priority,
        COUNT(*) AS total_projects,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_projects,
        ROUND((SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) / COUNT(*)) * 100, 2) AS completion_rate,
        AVG(TIMESTAMPDIFF(DAY, start_datetime, IFNULL(completed_date, NOW()))) AS avg_duration_days
      FROM projects
      WHERE priority IS NOT NULL
      GROUP BY priority
      ORDER BY FIELD(priority, 'high', 'medium', 'low')
    `);
    
    res.json(results);
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get user performance analytics
router.get("/user-performance", async (req, res) => {
  try {
    const [results] = await pool.query(`
      SELECT 
        u.id AS user_id,
        u.name AS user_name,
        COUNT(DISTINCT p.id) AS assigned_projects,
        SUM(CASE WHEN p.status = 'completed' THEN 1 ELSE 0 END) AS completed_projects,
        ROUND((SUM(CASE WHEN p.status = 'completed' THEN 1 ELSE 0 END) / COUNT(DISTINCT p.id)) * 100, 2) AS completion_rate,
        AVG(TIMESTAMPDIFF(DAY, p.start_datetime, IFNULL(p.completed_date, NOW()))) AS avg_duration_days
      FROM users u
      JOIN teams t ON FIND_IN_SET(u.id, t.members) > 0 OR t.team_lead = u.id
      JOIN projects p ON t.id = p.team_id
      GROUP BY u.id
      ORDER BY completion_rate DESC
    `);
    
    res.json(results);
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get completion status by task duration (time buckets)
router.get("/by-duration", async (req, res) => {
  try {
    const [results] = await pool.query(`
      SELECT 
        CASE 
          WHEN TIMESTAMPDIFF(DAY, start_datetime, end_datetime) <= 7 THEN '0-7 days'
          WHEN TIMESTAMPDIFF(DAY, start_datetime, end_datetime) <= 14 THEN '8-14 days'
          WHEN TIMESTAMPDIFF(DAY, start_datetime, end_datetime) <= 30 THEN '15-30 days'
          ELSE '30+ days'
        END AS duration_bucket,
        COUNT(*) AS total_projects,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_projects,
        ROUND((SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) / COUNT(*)) * 100, 2) AS completion_rate
      FROM projects
      GROUP BY duration_bucket
      ORDER BY FIELD(duration_bucket, '0-7 days', '8-14 days', '15-30 days', '30+ days')
    `);
    
    res.json(results);
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get analytics for a specific team
router.get("/team/:teamId", async (req, res) => {
  const teamId = req.params.teamId;
  
  try {
    // Get basic team stats
    const [teamStats] = await pool.query(`
      SELECT 
        COUNT(*) AS total_projects,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_projects,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_projects,
        ROUND((SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) / COUNT(*)) * 100, 2) AS completion_rate,
        AVG(TIMESTAMPDIFF(DAY, start_datetime, IFNULL(completed_date, NOW()))) AS avg_duration_days
      FROM projects
      WHERE team_id = ?
    `, [teamId]);
    
    // Get completion trend over time for this team
    const [completionTrend] = await pool.query(`
      SELECT 
        DATE_FORMAT(completed_date, '%Y-%m') AS month,
        COUNT(*) AS completed_count
      FROM projects
      WHERE team_id = ?
      AND status = 'completed'
      AND completed_date IS NOT NULL
      AND completed_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
      GROUP BY month
      ORDER BY month
    `, [teamId]);
    
    // Get member performance within this team
    const [memberPerformance] = await pool.query(`
      SELECT 
        u.id AS user_id,
        u.name AS user_name,
        COUNT(DISTINCT p.id) AS assigned_projects,
        SUM(CASE WHEN p.status = 'completed' AND p.created_by = u.id THEN 1 ELSE 0 END) AS completed_projects
      FROM teams t
      JOIN users u ON FIND_IN_SET(u.id, t.members) > 0 OR t.team_lead = u.id
      LEFT JOIN projects p ON t.id = p.team_id
      WHERE t.id = ?
      GROUP BY u.id
    `, [teamId]);
    
    res.json({
      teamStats: teamStats[0],
      completionTrend,
      memberPerformance
    });
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).json({ error: err.message });
  }
});

// Get detailed analytics dashboard data
router.get("/dashboard", async (req, res) => {
  try {
    // Run multiple queries concurrently
    const [overallStats, teamStats, timeline, priorityStats, durationStats] = await Promise.all([
      pool.query(`
        SELECT 
          COUNT(*) AS total_projects,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_projects,
          SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active_projects,
          ROUND((SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) / COUNT(*)) * 100, 2) AS completion_rate
        FROM projects
      `),
      pool.query(`
        SELECT 
          t.id AS team_id,
          t.name AS team_name,
          COUNT(p.id) AS total_projects,
          SUM(CASE WHEN p.status = 'completed' THEN 1 ELSE 0 END) AS completed_projects
        FROM teams t
        LEFT JOIN projects p ON t.id = p.team_id
        GROUP BY t.id
        ORDER BY COUNT(p.id) DESC
        LIMIT 5
      `),
      pool.query(`
        SELECT 
          DATE_FORMAT(completed_date, '%Y-%m') AS month,
          COUNT(*) AS completed_count
        FROM projects
        WHERE status = 'completed'
        AND completed_date IS NOT NULL
        AND completed_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
        GROUP BY month
        ORDER BY month
      `),
      pool.query(`
        SELECT 
          priority,
          COUNT(*) AS total_projects,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_projects
        FROM projects
        WHERE priority IS NOT NULL
        GROUP BY priority
      `),
      pool.query(`
        SELECT 
          CASE 
            WHEN TIMESTAMPDIFF(DAY, start_datetime, end_datetime) <= 7 THEN '0-7 days'
            WHEN TIMESTAMPDIFF(DAY, start_datetime, end_datetime) <= 14 THEN '8-14 days'
            WHEN TIMESTAMPDIFF(DAY, start_datetime, end_datetime) <= 30 THEN '15-30 days'
            ELSE '30+ days'
          END AS duration_bucket,
          COUNT(*) AS total_projects,
          SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_projects
        FROM projects
        GROUP BY duration_bucket
      `)
    ]);
    
    res.json({
      overallStats: overallStats[0][0],
      teamStats: teamStats[0],
      timeline: timeline[0],
      priorityStats: priorityStats[0],
      durationStats: durationStats[0]
    });
  } catch (err) {
    console.error("Database error:", err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;