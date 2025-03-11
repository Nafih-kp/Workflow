require("dotenv").config();
const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const bodyParser = require("body-parser");
const teamRoutes = require("./routes/teamRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const adminRoutes = require("./routes/admin");
const authRoutes = require("./routes/auth");
const hrRoutes = require("./routes/hrRoutes");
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

// Signup API with HR access code validation
app.post("/api/signup", (req, res) => {
  const { username, email, password, role, accessCode } = req.body;
  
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

    // Special handling for HR registration
    if (userRole === "hr") {
      // Validate access code is provided
      if (!accessCode) {
        return res.status(400).json({ message: "Access code is required for HR registration" });
      }
      
      // Check if the access code exists and is valid
      db.query(
        "SELECT * FROM admin_invites WHERE invite_code = ? AND is_used = FALSE", 
        [accessCode], 
        (err, invites) => {
          if (err) {
            console.error("Database error:", err);
            return res.status(500).json({ message: "Database error" });
          }
          
          console.log("Access code check:", accessCode, invites.length);
          
          if (invites.length === 0) {
            return res.status(400).json({ message: "Invalid or expired access code" });
          }
          
          // Valid access code found, insert user
          db.query(
            "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
            [username, email, password, userRole],
            (err, result) => {
              if (err) {
                console.error("Database error:", err);
                return res.status(500).json({ message: "Database error" });
              }
              
              // Mark access code as used
              db.query(
                "UPDATE admin_invites SET is_used = TRUE WHERE invite_code = ?",
                [accessCode],
                (err) => {
                  if (err) {
                    console.error("Error updating access code:", err);
                    // We don't return an error here since the user is already created
                  }
                  
                  res.status(201).json({ message: "HR signup successful!" });
                }
              );
            }
          );
        }
      );
    } else if (userRole === "employee" && accessCode) {
      // Handle employee registration with HR access code
      db.query(
        "SELECT * FROM hr_invites WHERE invite_code = ? AND is_used = FALSE", 
        [accessCode], 
        (err, invites) => {
          if (err) {
            console.error("Database error:", err);
            return res.status(500).json({ message: "Database error" });
          }
          
          if (invites.length === 0) {
            return res.status(400).json({ message: "Invalid or expired access code" });
          }
          
          // Valid access code found, insert user
          db.query(
            "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
            [username, email, password, userRole],
            (err, result) => {
              if (err) {
                console.error("Database error:", err);
                return res.status(500).json({ message: "Database error" });
              }
              
              // Mark access code as used
              db.query(
                "UPDATE hr_invites SET is_used = TRUE WHERE invite_code = ?",
                [accessCode],
                (err) => {
                  if (err) {
                    console.error("Error updating access code:", err);
                    // We don't return an error here since the user is already created
                  }
                  
                  res.status(201).json({ message: "Employee signup successful!" });
                }
              );
            }
          );
        }
      );
    } else {
      // Regular user signup (non-HR)
      const insertUserQuery = "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)";
      db.query(insertUserQuery, [username, email, password, userRole], (err, result) => {
        if (err) {
          console.error("Database error:", err);
          return res.status(500).json({ message: "Database error" });
        }

        res.status(201).json({ message: "Signup successful!" });
      });
    }
  });
});

// Login API
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;

  const query = "SELECT id, name, email, role FROM users WHERE email = ? AND password = ?";
  db.query(query, [email, password], (err, results) => {
    if (err) return res.status(500).json({ error: "Database error" });
    
    if (results.length === 0) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Return user data including role
    res.json({ message: "Login successful", user: results[0] });
  });
});

// Use routes
app.use("/api", teamRoutes);
app.use("/api", dashboardRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/hr", hrRoutes);

// Add route to check access code (for debugging)
app.get("/api/check-access-code/:code", (req, res) => {
  const code = req.params.code;
  db.query(
    "SELECT * FROM admin_invites WHERE invite_code = ? AND is_used = FALSE",
    [code],
    (err, results) => {
      if (err) return res.status(500).json({ error: "Database error" });
      res.json({ 
        valid: results.length > 0,
        found: results.length,
        results: results 
      });
    }
  );
});

// Add route to check HR access code (for debugging)
app.get("/api/check-hr-code/:code", (req, res) => {
  const code = req.params.code;
  db.query(
    "SELECT * FROM hr_invites WHERE invite_code = ? AND is_used = FALSE",
    [code],
    (err, results) => {
      if (err) return res.status(500).json({ error: "Database error" });
      res.json({ 
        valid: results.length > 0,
        found: results.length,
        results: results 
      });
    }
  );
});

const PORT = process.env.PORT || 5000;
app.listen(5000, () => console.log("Backend running on port 5000"));