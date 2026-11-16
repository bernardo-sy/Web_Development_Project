import jwt from "jsonwebtoken";
import pool from "../db.js";

export async function requireAdminAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Not logged in" });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    if (payload.type !== "admin") throw new Error("Wrong token type");

    const [rows] = await pool.query(
      "SELECT id, email, status FROM admins WHERE id = ?",
      [payload.id]
    );
    const admin = rows[0];

    if (!admin || admin.status !== "active") {
      return res.status(403).json({ message: "Admin account is not active" });
    }

    req.admin = admin;
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}