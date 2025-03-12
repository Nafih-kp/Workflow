require("dotenv").config();
const express = require("express");
const router = express.Router();
const mysql = require("mysql2");
const app = express();

app.use(express.json());

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});


// API to create a new project
router.post("/projects", (req, res) => {
  console.log("Received project data:", req.body); // Add this line
  const { teamId, task, startDateTime, endDateTime, description, priority } = req.body;
  
  // Validate required fields
  if (!teamId || !task || !startDateTime || !endDateTime) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  
  const query = `
    INSERT INTO projects (team_id, task_name, start_datetime, end_datetime, description, priority)
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  
  db.query(
    query,
    [teamId, task, startDateTime, endDateTime, description, priority],
    (err, result) => {
      if (err) {
        console.error("Database error:", err); // Add this line
        return res.status(500).json({ error: err.message });
      }
      res.status(201).json({ 
        id: result.insertId,
        message: "Project created successfully" 
      });
    }
  );
});
// API to fetch projects for a specific team
router.get("/projects/:teamId", (req, res) => {
  const teamId = req.params.teamId;
  
  db.query(
    "SELECT * FROM projects WHERE team_id = ?",
    [teamId],
    (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(result);
    }
  );
});

// API to fetch all teams from the database
router.get("/teams", (req, res) => {
    db.query("SELECT id, team_name FROM teams", (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(result);
    });
  });
  

module.exports = router;