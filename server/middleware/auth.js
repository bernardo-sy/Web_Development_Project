import jwt from "jsonwebtoken";
import pool from "../db.js";

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Not logged in" });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.type !== "user") throw new Error("Wrong token type");

    const [rows] = await pool.query(
      "SELECT id, email, status FROM users WHERE id = ?",
      [payload.id]
    );
    const user = rows[0];

    if (!user || user.status !== "active") {
      return res.status(403).json({ message: "Account is not active" });
    }

    req.user = user;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}