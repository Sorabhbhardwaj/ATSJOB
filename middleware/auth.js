import jwt from "jsonwebtoken";

export const authMiddleware = (req, res, next) => {
    const authHeader = req.headers.authorization;

    // 1. Check if the header exists at all
    if (!authHeader) {
        return res.status(401).json({ message: "No token provided" });
    }

    try {
        // 2. Split "Bearer <token>" by the space and grab just the token part
        const token = authHeader.split(" ")[1]; 

        if (!token) {
            return res.status(401).json({ message: "Malformed token header" });
        }

        // 3. Verify the clean, raw cryptographic token string
        const decoded = jwt.verify(token, "secret_key");

        req.user = decoded; // Attach user info to request

        next();
    } catch (err) {
        console.error("JWT Verification failed:", err.message); // Helpful for backend terminal debugging
        return res.status(401).json({ message: "Invalid token" });
    }
};