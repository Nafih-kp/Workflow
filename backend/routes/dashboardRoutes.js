require("dotenv").config();
const express = require("express");
const router = express.Router();
const mysql = require("mysql2");

router.use(express.json());

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

// API to create a new project
router.post("/projects", (req, res) => {
  console.log("Received project data:", req.body);
  const { teamId, task, startDateTime, endDateTime, description, priority } = req.body;
  const createdBy = req.headers['userid']; // Get the user who's creating the project
  
  // Validate required fields
  if (!teamId || !task || !startDateTime || !endDateTime) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  
  const query = `
    INSERT INTO projects (team_id, task_name, start_datetime, end_datetime, description, priority, status, created_by)
    VALUES (?, ?, ?, ?, ?, ?, 'active', ?)
  `;
  
  db.query(
    query,
    [teamId, task, startDateTime, endDateTime, description, priority, createdBy],
    (err, result) => {
      if (err) {
        console.error("Database error:", err);
        return res.status(500).json({ error: err.message });
      }
      res.status(201).json({ 
        id: result.insertId,
        message: "Project created successfully" 
      });
    }
  );
});

// API to mark a project as complete
router.put("/projects/:projectId/complete", (req, res) => {
  const projectId = req.params.projectId;
  const requestingUserId = req.headers['userid']; // Get the user trying to complete the project
  
  // First check if the requesting user is the creator of the project/team
  const checkCreatorQuery = `
    SELECT p.created_by AS project_creator, t.created_by AS team_creator, t.id AS team_id
    FROM projects p
    JOIN teams t ON p.team_id = t.id
    WHERE p.id = ?
  `;
  
  db.query(checkCreatorQuery, [projectId], (err, result) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ error: err.message });
    }
    
    if (result.length === 0) {
      return res.status(404).json({ error: "Project not found" });
    }
    
    const { project_creator, team_creator, team_id } = result[0];
    
    // If requesting user is the project creator or team creator, mark as complete immediately
    if (requestingUserId == project_creator || requestingUserId == team_creator) {
      completeProject(projectId, res);
    } 
    // Otherwise, create a notification for approval
    else {
      createCompletionRequest(projectId, requestingUserId, team_creator, team_id, res);
    }
  });
});

// Helper function to complete a project
function completeProject(projectId, res) {
  const query = `
    UPDATE projects 
    SET status = 'completed', completed_date = NOW() 
    WHERE id = ?
  `;
  
  db.query(query, [projectId], (err, result) => {
    if (err) {
      console.error("Database error:", err);
      return res.status(500).json({ error: err.message });
    }
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: "Project not found" });
    }
    
    res.json({ 
      message: "Project marked as complete successfully",
      projectId: projectId
    });
  });
}

// Helper function to create a completion request notification
function createCompletionRequest(projectId, requestingUserId, approverUserId, teamId, res) {
  // First get the project name for the notification
  db.query("SELECT task_name FROM projects WHERE id = ?", [projectId], (err, projects) => {
    if (err || projects.length === 0) {
      return res.status(500).json({ error: err ? err.message : "Project not found" });
    }
    
    const projectName = projects[0].task_name;
    
    // Insert notification
    const notificationQuery = `
      INSERT INTO notifications (
        user_id, 
        type, 
        content, 
        status, 
        action_by, 
        related_project_id,
        related_team_id
      ) VALUES (?, 'completion_request', ?, 'pending', ?, ?, ?)
    `;
    
    const notificationContent = JSON.stringify({
      message: `Request to mark project "${projectName}" as complete`,
      projectId: projectId
    });
    
    db.query(
      notificationQuery, 
      [approverUserId, notificationContent, requestingUserId, projectId, teamId],
      (err, result) => {
        if (err) {
          console.error("Error creating notification:", err);
          return res.status(500).json({ error: err.message });
        }
        
        res.json({ 
          message: "Completion request sent to team owner for approval",
          projectId: projectId,
          notificationId: result.insertId
        });
      }
    );
  });
}

// New API to handle completion requests (approve/reject)
router.put("/projects/:projectId/completion-request/:action", (req, res) => {
  const { projectId, action } = req.params;
  const notificationId = req.body.notificationId;
  const userId = req.headers['userid'];
  
  // First verify the user has permission to approve/reject
  const verifyQuery = `
    SELECT p.id, n.id AS notification_id
    FROM projects p
    JOIN teams t ON p.team_id = t.id
    JOIN notifications n ON n.related_project_id = p.id
    WHERE p.id = ? AND n.id = ? AND n.user_id = ? AND n.status = 'pending'
  `;
  
  db.query(verifyQuery, [projectId, notificationId, userId], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (result.length === 0) {
      return res.status(403).json({ error: "Unauthorized or notification not found" });
    }
    
    // Update notification status
    const notificationStatus = action === 'approve' ? 'approved' : 'rejected';
    db.query(
      "UPDATE notifications SET status = ?, processed_at = NOW() WHERE id = ?",
      [notificationStatus, notificationId],
      (err) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        
        // If approved, complete the project
        if (action === 'approve') {
          completeProject(projectId, res);
        } else {
          res.json({ message: "Completion request rejected" });
        }
      }
    );
  });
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

// API to delete a project (only for team creator)
router.delete("/projects/:projectId", (req, res) => {
  const projectId = req.params.projectId;
  const userId = req.headers['userid'];
  
  // Check if user has permission to delete the project
  const checkPermissionQuery = `
    SELECT p.id, t.created_by AS team_creator
    FROM projects p
    JOIN teams t ON p.team_id = t.id
    WHERE p.id = ?
  `;
  
  db.query(checkPermissionQuery, [projectId], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    if (result.length === 0) {
      return res.status(404).json({ error: "Project not found" });
    }
    
    if (result[0].team_creator != userId) {
      return res.status(403).json({ error: "Only team creator can delete projects" });
    }
    
    // Delete the project
    db.query("DELETE FROM projects WHERE id = ?", [projectId], (err, deleteResult) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      
      // Also delete any notifications related to this project
      db.query("DELETE FROM notifications WHERE related_project_id = ?", [projectId]);
      
      res.json({ 
        message: "Project deleted successfully",
        projectId: projectId
      });
    });
  });
});

router.get("/teams", (req, res) => {
  const loggedInAdminId = req.headers["adminid"];
  const loggedInHrId = req.headers["hrid"]; 
  const loggedInUserId = req.headers["userid"];

  console.log("Headers received:", req.headers);
  
  // For admin users - show teams they created
  if (loggedInAdminId) {
    console.log(`Fetching teams for admin ID: ${loggedInAdminId}`);
    db.query("SELECT * FROM teams WHERE created_by = ?", [loggedInAdminId], (err, result) => {
      processTeamsQuery(err, result, res);
    });
  }
  // For HR users - show teams they created OR are members of
  else if (loggedInHrId) {
    console.log(`Fetching teams for HR ID: ${loggedInHrId}`);
    const query = `
      SELECT * FROM teams 
      WHERE created_by = ? 
         OR FIND_IN_SET(?, members) > 0 
         OR team_lead = ?
    `;
    
    db.query(
      query,
      [loggedInHrId, loggedInHrId, loggedInHrId],
      (err, result) => {
        if (err) {
          console.error("DB error fetching HR teams:", err);
          return res.status(500).json({ error: err.message });
        }
        console.log(`Found ${result.length} teams for HR ${loggedInHrId}`);
        processTeamsQuery(err, result, res);
      }
    );
  }
  // For employees - show teams they are members of
  else if (loggedInUserId) {
    console.log(`Fetching teams for employee ID: ${loggedInUserId}`);
    const query = `
      SELECT * FROM teams 
      WHERE FIND_IN_SET(?, members) > 0 
         OR team_lead = ? 
         OR created_by = ?
    `;
    
    db.query(query, [loggedInUserId, loggedInUserId, loggedInUserId], (err, result) => {
      if (err) {
        console.error("DB error fetching employee teams:", err);
        return res.status(500).json({ error: err.message });
      }
      console.log(`Found ${result.length} teams for employee ${loggedInUserId}`);
      processTeamsQuery(err, result, res);
    });
  }
  
  // Fallback - no role header provided
  else {
    console.log("No role header provided. Looking for any role header that might be lowercase.");
    
    // Check if headers might be lowercase due to Express normalization
    const adminId = req.headers["adminid"] || req.headers["Adminid"] || req.headers["AdminId"];
    const hrId = req.headers["hrid"] || req.headers["Hrid"] || req.headers["HrId"];
    const employeeId = req.headers["employeeid"] || req.headers["Employeeid"] || req.headers["EmployeeId"];
    
    if (adminId) {
      console.log(`Fetching teams for admin ID (lowercase): ${adminId}`);
      db.query("SELECT * FROM teams WHERE created_by = ?", [adminId], (err, result) => {
        processTeamsQuery(err, result, res);
      });
    } else if (hrId) {
      console.log(`Fetching teams for HR ID (lowercase): ${hrId}`);
      const query = `
        SELECT * FROM teams 
        WHERE created_by = ? 
           OR FIND_IN_SET(?, members) > 0 
           OR team_lead = ?
      `;
      db.query(query, [hrId, hrId, hrId], (err, result) => {
        processTeamsQuery(err, result, res);
      });
    } else if (employeeId) {
      console.log(`Fetching teams for employee ID (lowercase): ${employeeId}`);
      db.query(
        "SELECT * FROM teams WHERE FIND_IN_SET(?, members) > 0 OR team_lead = ? OR created_by = ?", 
        [employeeId, employeeId, employeeId], 
        (err, result) => {
          processTeamsQuery(err, result, res);
        }
      );
    } else {
      console.log("Fetching all teams (no role header found at all)");
      db.query("SELECT * FROM teams", (err, result) => {
        processTeamsQuery(err, result, res);
      });
    }
  }

  // Fixed processTeamsQuery function to properly handle the response
  function processTeamsQuery(err, teamsResult, res) {
    if (err) {
      console.error("Database error in processTeamsQuery:", err);
      return res.status(500).json({ error: err.message });
    }
    
    console.log(`Processing ${teamsResult?.length || 0} teams`);
    
    if (!teamsResult || teamsResult.length === 0) {
      console.log("No teams found");
      return res.json([]);
    }
    
    db.query("SELECT id, name FROM users", (err, usersResult) => {
      if (err) {
        console.error("Error fetching users:", err);
        return res.status(500).json({ error: err.message });
      }
      
      const usersMap = usersResult.reduce((acc, user) => {
        acc[user.id] = user.name;
        return acc;
      }, {});
      
      const enhancedTeams = teamsResult.map(team => {
        const members = team.members ? team.members.split(',') : [];
        console.log(`Team ${team.id} members:`, members);
        
        return {
          ...team,
          teamLeadName: usersMap[team.team_lead] || `Unknown (ID: ${team.team_lead})`,
          memberNames: members.map(id => usersMap[id] || `Unknown (ID: ${id})`)
        };
      });
      
      console.log("Enhanced teams data:", enhancedTeams);
      res.json(enhancedTeams);
    });
  }
});

// API to get notifications for a user
router.get("/notifications", (req, res) => {
  const userId = req.headers['userid'];
  
  if (!userId) {
    return res.status(400).json({ error: "User ID required" });
  }
  
  const query = `
    SELECT n.*, 
           u.name AS action_by_name,
           p.task_name AS project_name
    FROM notifications n
    LEFT JOIN users u ON n.action_by = u.id
    LEFT JOIN projects p ON n.related_project_id = p.id
    WHERE n.user_id = ?
    ORDER BY n.created_at DESC
  `;
  
  db.query(query, [userId], (err, result) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    
    res.json(result);
  });
});

module.exports = router;