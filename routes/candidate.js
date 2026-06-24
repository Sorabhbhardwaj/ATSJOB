
import express from "express";
import { authMiddleware } from "../middleware/auth.js";
const router=express.Router();

router.get("/profile", authMiddleware, async (req, res) => {
    res.json({
        message: "Protected data",
        user: req.user
    });
});