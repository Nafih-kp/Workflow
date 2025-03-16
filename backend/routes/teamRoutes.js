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

// New endpoint to get the current authenticated user
// This would typically use the JWT token from request headers
router.get("/current-user", (req, res) => {
  // In a real application, you would extract the user ID from the session or JWT token
  // For example:
  // const token = req.headers.authorization?.split(' ')[1];
  // const decodedToken = jwt.verify(token, process.env.JWT_SECRET);
  // const userId = decodedToken.userId;
  
  // For demonstration, we'll use a user ID from a session or cookie
  // You should implement proper authentication middleware
  
  // IMPORTANT: Replace this with your actual authentication logic
  const userId = req.session?.userId || 1; // Fallback to ID 1 for demo purposes
  
  db.query("SELECT id, name, role FROM users WHERE id = ?", [userId], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (result.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }
    
    res.json(result[0]);
  });
});

// API to fetch logged-in user's accessible members based on relationships
router.get("/available-members/:userId", (req, res) => {
  const userId = req.params.userId;
  
  // First, get the user's details
  db.query("SELECT id, name, role FROM users WHERE id = ?", [userId], (err, userResult) => {
    if (err) {
      console.error("Error fetching user:", err);
      return res.status(500).json({ error: err.message });
    }
    
    if (userResult.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }
    
    const user = userResult[0];
    console.log(`User ${user.id} (${user.name}) has role: ${user.role}`);
    
    if (user.role === 'admin') {
      // Admin can see all HRs linked to them
      const hrQuery = `
        SELECT u.id, u.name, u.role 
        FROM users u
        JOIN unified_relationships ur ON u.id = ur.hr_id
        WHERE ur.admin_id = ? AND ur.relationship_type = 'admin_hr'
      `;
      
      // Execute the query to get HRs
      db.query(hrQuery, [userId], (err, hrResult) => {
        if (err) {
          console.error("Error fetching HRs:", err);
          return res.status(500).json({ error: err.message });
        }
        
        console.log(`Found ${hrResult.length} HR members for admin ${userId}`);
        
        // If no HRs found and in development environment, use fallback
        if (hrResult.length === 0 && (process.env.NODE_ENV === 'development' || !process.env.NODE_ENV)) {
          console.log("No HR relationships found, using development fallback");
          db.query("SELECT id, name, role FROM users WHERE role = 'hr'", (err, fallbackHrResult) => {
            if (err) {
              console.error("Fallback HR query error:", err);
              return res.json([]);
            }
            
            // Return HRs only
            console.log(`Returning ${fallbackHrResult.length} fallback HR users`);
            res.json(fallbackHrResult);
          });
          return;
        }
        
        // If HRs are found, get all their employees
        if (hrResult.length > 0) {
          // Extract HR IDs
          const hrIds = hrResult.map(hr => hr.id);
          
          // Query to get all employees under these HRs
          const employeeQuery = `
            SELECT u.id, u.name, u.role, ur.hr_id AS managed_by_hr
            FROM users u
            JOIN unified_relationships ur ON u.id = ur.employee_id
            WHERE ur.hr_id IN (?) AND ur.relationship_type = 'hr_employee'
          `;
          
          db.query(employeeQuery, [hrIds], (err, employeeResult) => {
            if (err) {
              console.error("Error fetching employees:", err);
              // Still return HRs even if employee fetch fails
              return res.json(hrResult);
            }
            
            console.log(`Found ${employeeResult.length} employees under ${hrResult.length} HRs`);
            
            // Combine both results and return
            // Add a flag to distinguish HR vs Employee records
            const combinedResults = [
              ...hrResult.map(hr => ({...hr, is_direct_report: true})),
              ...employeeResult.map(emp => ({...emp, is_direct_report: false}))
            ];
            
            res.json(combinedResults);
          });
        } else {
          // No HRs found and not in development mode
          res.json([]);
        }
      });
      
    } else if (user.role === 'hr') {
      // HR can see all employees linked to them
      const query = `
        SELECT u.id, u.name, u.role 
        FROM users u
        JOIN unified_relationships ur ON u.id = ur.employee_id
        WHERE ur.hr_id = ? AND ur.relationship_type = 'hr_employee'
      `;
      
      // Execute the query to get available employees
      db.query(query, [userId], (err, result) => {
        if (err) {
          console.error("Error fetching available employee members:", err);
          return res.status(500).json({ error: err.message });
        }
        
        console.log(`Found ${result.length} available employee members for HR ${userId}`);
        
        // Fallback for development environment if no relationships found
        if (result.length === 0 && (process.env.NODE_ENV === 'development' || !process.env.NODE_ENV)) {
          console.log("No employee relationships found for HR, checking development environment...");
          
          const fallbackQuery = "SELECT id, name, role FROM users WHERE role = 'employee'";
              
          console.log("Using fallback query:", fallbackQuery);
          
          db.query(fallbackQuery, (err, fallbackResult) => {
            if (err) {
              console.error("Fallback employee query error:", err);
              return res.json([]);
            }
            console.log(`Returning ${fallbackResult.length} fallback employee users`);
            res.json(fallbackResult);
          });
        } else {
          res.json(result);
        }
      });
    } else {
      // Employees don't manage anyone
      console.log(`User ${userId} is an employee, returning empty array`);
      return res.json([]);
    }
  });
});

router.get("/users/:id", (req, res) => {
  const userId = req.params.id;
  
  db.query("SELECT id, name, role FROM users WHERE id = ?", [userId], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (result.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }
    
    res.json(result[0]);
  });
});

// Original users API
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
  const { teamName, members, teamLead, createdBy } = req.body;
  const membersList = members.join(",");
  const sql = "INSERT INTO teams (team_name, team_lead, members, created_by) VALUES (?, ?, ?, ?)";
  
  db.query(sql, [teamName, teamLead, membersList, createdBy], (err, result) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: "Team created successfully" });
  });
});

// API to fetch all teams with resolved member names
router.get("/teams", (req, res) => {
  db.query("SELECT * FROM teams", (err, teamsResult) => {
    if (err) return res.status(500).json({ error: err.message });
    
    db.query("SELECT id, name FROM users", (err, usersResult) => {
      if (err) return res.status(500).json({ error: err.message });
      
      const usersMap = {};
      usersResult.forEach(user => {
        usersMap[user.id] = user.name;
      });
      
      const enhancedTeams = teamsResult.map(team => {
        const memberIds = team.members.split(',');
        const memberNames = memberIds.map(id => usersMap[id] || `Unknown (ID: ${id})`);
        
        return {
          ...team,
          teamLeadName: usersMap[team.team_lead] || `Unknown (ID: ${team.team_lead})`,
          memberNames: memberNames
        };
      });
      
      res.json(enhancedTeams);
    });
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