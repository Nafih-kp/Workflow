require("dotenv").config();
const express = require("express");
const router = express.Router();
const mysql = require("mysql2");
const app = express();
const bcrypt = require("bcrypt"); // Added for password hashing

app.use(express.json());

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

// Signup route with employee and HR registration handling
router.post("/signup", async (req, res) => {
    try {
        const { username, email, password, role, accessCode } = req.body;
        
        // Validate required fields
        if (!username || !email || !password) {
            return res.status(400).json({ message: "Missing required fields" });
        }

        // Check if user with this email already exists
        const [existingUsers] = await db.promise().query(
            "SELECT * FROM users WHERE email = ?", 
            [email]
        );
        
        if (existingUsers.length > 0) {
            return res.status(400).json({ message: "Email already in use" });
        }

        // Hash the password
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Special handling for HR registration
        if (role === "hr") {
            // Validate access code is provided
            if (!accessCode) {
                return res.status(400).json({ message: "Access code is required for HR registration" });
            }
            
            // Check if the access code exists and is valid
            const [invites] = await db.promise().query(
                "SELECT * FROM admin_invites WHERE invite_code = ? AND is_used = FALSE", 
                [accessCode]
            );
            
            // Check if we actually got a valid access code result
            if (!invites || invites.length === 0) {
                return res.status(400).json({ message: "Invalid or expired HR access code" });
            }
            
            const admin_id = invites[0].admin_id;
            
            // Start a transaction to ensure data consistency
            const connection = await db.promise().getConnection();
            await connection.beginTransaction();
            
            try {
                // Insert the new HR user
                const [insertResult] = await connection.query(
                    "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, 'hr')", 
                    [username, email, hashedPassword]
                );
                
                // Mark the invite code as used
                await connection.query(
                    "UPDATE admin_invites SET is_used = TRUE WHERE invite_code = ?", 
                    [accessCode]
                );
                
                // Commit the transaction
                await connection.commit();
                connection.release();
                
                return res.status(201).json({ 
                    success: true, 
                    message: "HR registration successful",
                    userId: insertResult.insertId
                });
            } catch (error) {
                // If any error occurs, rollback the transaction
                await connection.rollback();
                connection.release();
                throw error;
            }
        } 
        // New special handling for employee registration
        else if (role === "employee") {
            // Validate access code is provided
            if (!accessCode) {
                return res.status(400).json({ message: "Access code is required for employee registration" });
            }
            
            // Check if the access code exists and is valid in hr_invites table
            const [invites] = await db.promise().query(
                "SELECT * FROM hr_invites WHERE invite_code = ? AND is_used = FALSE", 
                [accessCode]
            );
            
            // Check if we actually got a valid access code result
            if (!invites || invites.length === 0) {
                return res.status(400).json({ message: "Invalid or expired employee access code" });
            }
            
            const hr_id = invites[0].hr_id;
            
            // Start a transaction to ensure data consistency
            const connection = await db.promise().getConnection();
            await connection.beginTransaction();
            
            try {
                // Insert the new employee user
                const [insertResult] = await connection.query(
                    "INSERT INTO users (name, email, password, role, invited_by) VALUES (?, ?, ?, 'employee', ?)", 
                    [username, email, hashedPassword, hr_id]
                );
                
                // Mark the invite code as used
                await connection.query(
                    "UPDATE hr_invites SET is_used = TRUE WHERE invite_code = ?", 
                    [accessCode]
                );
                
                // Commit the transaction
                await connection.commit();
                connection.release();
                
                return res.status(201).json({ 
                    success: true, 
                    message: "Employee registration successful",
                    userId: insertResult.insertId
                });
            } catch (error) {
                // If any error occurs, rollback the transaction
                await connection.rollback();
                connection.release();
                throw error;
            }
        } else {
            // Handle admin registration (without access code)
            const [result] = await db.promise().query(
                "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)", 
                [username, email, hashedPassword, role]
            );
            
            return res.status(201).json({ 
                success: true, 
                message: "Signup successful!",
                userId: result.insertId
            });
        }
    } catch (error) {
        console.error("Signup error:", error);
        return res.status(500).json({ message: "Internal server error", error: error.message });
    }
});

module.exports = router;