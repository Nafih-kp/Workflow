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

// API to fetch logged-in users from the database
router.get("/users", (req, res) => {
    db.query("SELECT id, name, role FROM users", (err, result) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json(result);
    });
  });
  
// API to create a new team
router.post("/create-team", (req, res) => {
    const { teamName, members, teamLead } = req.body;
    const membersList = members.join(","); // Convert array to comma-separated string
    // Insert the new team into the teams table
    const sql = "INSERT INTO teams (team_name, team_lead, members) VALUES (?, ?, ?)";
    
    db.query(sql, [teamName, teamLead, membersList], (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: "Team created successfully" })
    });
  });

  // API to fetch all teams
router.get("/teams", (req, res) => {
    db.query("SELECT * FROM teams", (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(result);
    });
  });

  // API to delete a team by ID
router.delete("/delete-team/:id", (req, res) => {
    const teamId = req.params.id;
  
    const sql = "DELETE FROM teams WHERE id = ?";
    db.query(sql, [teamId], (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
  
      res.json({ message: "Team deleted successfully" });
    });
  });
  
  
  module.exports = router;

