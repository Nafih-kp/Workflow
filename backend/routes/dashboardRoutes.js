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

// API to fetch all teams from the database
router.get("/teams", (req, res) => {
    db.query("SELECT id, team_name FROM teams", (err, result) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json(result);
    });
  });
  

module.exports = router;