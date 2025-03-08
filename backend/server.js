require("dotenv").config();
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const bodyParser = require("body-parser");
const teamRoutes = require("./routes/teamRoutes"); // Import team routes
const dashboardRoutes = require("./routes/dashboardRoutes"); // Import dashboard routes

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.json());

// Connect to MySQL
const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

db.connect(err => {
  if (err) {
    console.error("Database connection failed:", err);
    return;
  }
  console.log("Connected to MySQL database!");
});

// Signup API
app.post("/api/signup", (req, res) => {
  const { username, email, password, role } = req.body;
  
  // Validate input
  if (!username || !email || !password) {
    return res.status(400).json({ message: "All fields are required" });
  }

  // Default role to 'employee' if not provided
  const userRole = role || "employee";

  // Check if user already exists
  const checkUserQuery = "SELECT * FROM users WHERE email = ?";
  db.query(checkUserQuery, [email], (err, results) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ message: "Database error" });
    }

    if (results.length > 0) {
      return res.status(400).json({ message: "User already exists" });
    }

    // Insert user into the database with role
    const insertUserQuery = "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)";
    db.query(insertUserQuery, [username, email, password, userRole], (err, result) => {
      if (err) {
        console.error("Database error:", err);
        return res.status(500).json({ message: "Database error" });
      }

      res.status(201).json({ message: "Signup successful!" });
    });
  });
});

// Login API
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;

  const query = "SELECT id, name, email, role FROM users WHERE email = ? AND password = ?";
  db.query(query, [email, password], (err, results) => {
    if (err) return res.status(500).send(err);
    
    if (results.length === 0) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Return user data including role
    res.json({ message: "Login successful", user: results[0] });
  });
});

// Use team routes
app.use("/api", teamRoutes); // Now routes will be accessible as /api/team-members & /api/create-team

// Use team routes
app.use("/api", teamRoutes);

const PORT = process.env.PORT || 5000;
app.listen(5000, () => console.log("Backend running on port 5000"));
