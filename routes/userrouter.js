import express from "express";
import db from "../Db/db.js";
import jwt from "jsonwebtoken";
import { authMiddleware } from "../middleware/auth.js";
import bcrypt from "bcrypt";

const router = express.Router();

// ==================== SIGNUP ROUTE ====================
router.post("/signup", async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        // Optional but recommended: Check if user already exists
        const userCheck = await db.query("SELECT * FROM users WHERE email = $1", [email]);
        if (userCheck.rows.length > 0) {
            return res.status(400).json({ message: "Email already registered" });
        }

        // 1. Hash password
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // 2. Store in DB
        await db.query(
            "INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)",
            [name, email, hashedPassword, role]
        );

        res.status(201).json({
            message: "User created successfully"
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Internal server error"
        });
    }
});

// ==================== LOGIN ROUTE ====================
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        // 1. Check if user exists
        const result = await db.query(
            "SELECT * FROM users WHERE email = $1",
            [email]
        );

        const user = result.rows[0];

        if (!user) {
            return res.status(400).json({
                message: "Invalid credentials" // Vague message for security
            });
        }

        // 2. Compare password
        const isMatch = await bcrypt.compare(password, user.password_hash);

        if (!isMatch) {
            return res.status(400).json({
                message: "Invalid credentials"
            });
        }
        
        // 3. Generate JWT Token
        const token = jwt.sign(
            {
                id: user.user_id,
                email: user.email,
                role: user.role
            },
            "secret_key",   // TODO: Move to process.env.JWT_SECRET
            { expiresIn: "1h" }
        );

        // 4. Check if profile is complete BEFORE responding
        const profileCheck = await db.query(
            "SELECT * FROM candidate_profiles WHERE user_id = $1",
            [user.user_id]
        );

        const userData = {
            id: user.user_id,
            name: user.name,
            email: user.email,
            role: user.role
        };

        // If candidate profile is incomplete, send specific redirect instructions
        if (user.role === "candidate" && profileCheck.rows.length === 0) {
    return res.json({
        message: "Login successful, profile incomplete",
        token,
        profileComplete: false, // 👈 Frontend reads this directly
        user: {
            id: user.user_id,
            name: user.name,
            email: user.email,
            role: user.role // 👈 Frontend reads result.user.role
        }
    });
}

        // Default successful login response
        return res.json({
            message: "Login successful",
            token,
            user: userData,
            profileComplete: true
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({
            message: "Internal server error"
        });
    }
});

// Add this route to your existing router file containing /login and /signup

router.post("/candidateprofile", authMiddleware, async (req, res) => {
    // 1. Ensure only candidates can access this endpoint
    if (req.user.role !== "candidate") {
        return res.status(403).json({ message: "Access denied. Candidates only." });
    }

    const { headline, bio, skills } = req.body;
    const userId = req.user.id; // Extracted from authMiddleware token payload

    try {
        // Start database transaction
        await db.query("BEGIN");

        // 2. Insert or update candidate_profile
        // We handle default values for experience_years and location since they are missing from the form
        await db.query(
            `INSERT INTO candidate_profiles (user_id, headline, experience_years, location, resume_text)
             VALUES ($1, $2, $3, $4, $5)
             ON CONFLICT (user_id) 
             DO UPDATE SET headline = $2, resume_text = $5`,
            [userId, headline, 0.0, "Remote", bio]
        );

        // 3. Process skills array if provided
        if (skills && Array.isArray(skills) && skills.length > 0) {
            for (let skillName of skills) {
                // Ensure skill exists in master 'skills' table (case-insensitive check)
                const skillResult = await db.query(
                    `INSERT INTO skills (name) 
                     VALUES ($1) 
                     ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
                     RETURNING skill_id`,
                    [skillName]
                );
                
                const skillId = skillResult.rows[0].skill_id;

                // Associate the candidate user with this skill id in 'candidate_skills'
                await db.query(
                    `INSERT INTO candidate_skills (user_id, skill_id, proficiency_level)
                     VALUES ($1, $2, $3)
                     ON CONFLICT (user_id, skill_id) DO NOTHING`,
                    [userId, skillId, "intermediate"] // Defaulting to intermediate
                );
            }
        }

        // Commit transaction to disk
        await db.query("COMMIT");

        res.status(200).json({
            message: "Profile and skills updated successfully"
        });

    } catch (err) {
        // Rollback database changes if anything crashed during execution
        await db.query("ROLLBACK");
        console.error("Profile saving error:", err);
        res.status(500).json({
            message: "Internal server error failing to save profile mappings"
        });
    }
});

// GET AVAILABLE JOBS WITH COMPANY INFORMATION
router.get("/availablejobs", authMiddleware, async (req, res) => {
    try {
        // SQL JOIN query pulling details from jobs table and company table matching company_id
        const queryText = `
            SELECT j.job_id, j.title, j.location, j.job_type, j.min_experience, c.name AS company_name 
            FROM jobs j
            JOIN companies c ON j.company_id = c.company_id
            WHERE j.status = 'open'
            ORDER BY j.posted_at DESC
        `;
        const result = await db.query(queryText);
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Database query error reading job openings" });
    }
});

// SUBMIT JOB APPLICATION
router.post("/apply", authMiddleware, async (req, res) => {
    if (req.user.role !== "candidate") {
        return res.status(403).json({ message: "Access Denied. Candidates only." });
    }

    const { jobId } = req.body;
    const candidateId = req.user.id;

    try {
        // Insert application record. If they already applied, the UNIQUE rule stops duplicates
        await db.query(
            `INSERT INTO applications (job_id, candidate_id, current_status) 
             VALUES ($1, $2, 'applied')
             ON CONFLICT (job_id, candidate_id) DO NOTHING`,
            [jobId, candidateId]
        );

        res.status(201).json({ message: "Application processed successfully" });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Failed to log job application mapping" });
    }
});
// ==================== PROTECTED ROUTE ====================
router.get("/profile", authMiddleware, async (req, res) => {
    res.json({
        message: "Protected data",
        user: req.user
    });
});

export default router;