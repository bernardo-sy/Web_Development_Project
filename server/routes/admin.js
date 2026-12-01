import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import pool from "../db.js";
import { requireAdminAuth } from "../middleware/adminAuth.js";
import { requireAdminPin } from "../middleware/pin.js";

const router = Router();
const MAX_PIN_ATTEMPTS = 5;

const ACTIONS = {
  lock: "locked",
  suspend: "suspended",
  unlock: "active",
};

// POST /api/admin/login (public)
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  try {
    const [rows] = await pool.query("SELECT * FROM admins WHERE email = ?", [
      String(email).toLowerCase(),
    ]);
    const admin = rows[0];

    const invalid = () =>
      res.status(401).json({ message: "Invalid email or password" });

    if (!admin) return invalid();

    const match = await bcrypt.compare(password, admin.password_hash);
    if (!match) return invalid();

    if (admin.status !== "active") {
      return res.status(403).json({ message: "This admin account is disabled." });
    }

    const token = jwt.sign({ id: admin.id, type: "admin" }, process.env.JWT_SECRET, {
      expiresIn: "30m",
    });
    res.json({ token, admin: { id: admin.id, email: admin.email } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Everything below needs an admin login token
router.use(requireAdminAuth);

// POST /api/admin/verify-pin
router.post("/verify-pin", async (req, res) => {
  const { pin } = req.body;

  if (!/^\d{6}$/.test(pin || "")) {
    return res.status(400).json({ message: "PIN must be exactly 6 digits" });
  }

  try {
    const [rows] = await pool.query(
      `SELECT pin_hash, failed_pin_attempts,
              (pin_locked_until IS NOT NULL AND pin_locked_until > NOW()) AS is_locked
       FROM admins WHERE id = ?`,
      [req.admin.id]
    );
    const a = rows[0];

    if (a.is_locked) {
      return res.status(429).json({
        message: "Too many wrong attempts. Try again in a few minutes.",
      });
    }

    const match = await bcrypt.compare(pin, a.pin_hash);

    if (!match) {
      const attempts = a.failed_pin_attempts + 1;

      if (attempts >= MAX_PIN_ATTEMPTS) {
        await pool.query(
          `UPDATE admins SET failed_pin_attempts = 0,
           pin_locked_until = DATE_ADD(NOW(), INTERVAL 15 MINUTE) WHERE id = ?`,
          [req.admin.id]
        );
        return res.status(429).json({
          message: "PIN locked for 15 minutes after too many wrong attempts.",
        });
      }

      await pool.query("UPDATE admins SET failed_pin_attempts = ? WHERE id = ?", [
        attempts,
        req.admin.id,
      ]);
      return res.status(401).json({
        message: "Incorrect PIN",
        attemptsLeft: MAX_PIN_ATTEMPTS - attempts,
      });
    }

    await pool.query(
      "UPDATE admins SET failed_pin_attempts = 0, pin_locked_until = NULL WHERE id = ?",
      [req.admin.id]
    );

    const pinToken = jwt.sign(
      { id: req.admin.id, purpose: "pin", scope: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "60s", jwtid: crypto.randomUUID() }
    );
    res.json({ pinToken });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/admin/users: list (never includes passwords)
router.get("/users", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.email, u.status, u.created_at,
              COUNT(v.id) AS entry_count
       FROM users u
       LEFT JOIN vault_entries v ON v.user_id = u.id
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    );
    res.json({ users: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// PUT /api/admin/users/:id/status (PIN needed)
router.put("/users/:id/status", requireAdminPin, async (req, res) => {
  const { action, reason } = req.body;
  const newStatus = ACTIONS[action];
  const targetId = Number(req.params.id);

  if (!newStatus) {
    return res.status(400).json({ message: "Action must be lock, suspend, or unlock" });
  }
  if (action !== "unlock" && !reason?.trim()) {
    return res.status(400).json({ message: "A reason is required" });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      "SELECT id, email, status FROM users WHERE id = ? FOR UPDATE",
      [targetId]
    );
    const target = rows[0];

    if (!target || target.status === "deleted") {
      await conn.rollback();
      return res.status(404).json({ message: "User not found" });
    }

    await conn.query("UPDATE users SET status = ? WHERE id = ?", [newStatus, targetId]);
    await conn.query(
      `INSERT INTO admin_actions (admin_id, admin_email, target_user_id, target_email, action, reason)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [req.admin.id, req.admin.email, targetId, target.email, action, reason?.trim() || null]
    );

    await conn.commit();
    res.json({ message: `User ${action}ed`, status: newStatus });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: "Server error" });
  } finally {
    conn.release();
  }
});

// DELETE /api/admin/users/:id (PIN needed, permanent)
router.delete("/users/:id", requireAdminPin, async (req, res) => {
  const { reason } = req.body || {};
  const targetId = Number(req.params.id);

  if (!reason?.trim()) {
    return res.status(400).json({ message: "A reason is required" });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      "SELECT id, email FROM users WHERE id = ? FOR UPDATE",
      [targetId]
    );
    const target = rows[0];

    if (!target) {
      await conn.rollback();
      return res.status(404).json({ message: "User not found" });
    }

    await conn.query(
      `INSERT INTO admin_actions (admin_id, admin_email, target_user_id, target_email, action, reason)
       VALUES (?, ?, ?, ?, 'delete', ?)`,
      [req.admin.id, req.admin.email, targetId, target.email, reason.trim()]
    );
    await conn.query("DELETE FROM users WHERE id = ?", [targetId]);

    await conn.commit();
    res.json({ message: "User permanently deleted" });
  } catch (err) {
    await conn.rollback();
    console.error(err);
    res.status(500).json({ message: "Server error" });
  } finally {
    conn.release();
  }
});

// GET /api/admin/logs: audit trail
router.get("/logs", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, admin_email, action, reason, target_email, created_at
       FROM admin_actions
       ORDER BY created_at DESC
       LIMIT 200`
    );
    res.json({ logs: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/admin/activity: recent sign ups and password additions
// Shows only WHO did something and WHEN. Site names, usernames and
// passwords are never included, so admins still cannot see vault contents.
router.get("/activity", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `(SELECT 'signup' AS type, u.email, u.created_at AS happened_at
        FROM users u)
       UNION ALL
       (SELECT 'password_added' AS type, u.email, v.created_at AS happened_at
        FROM vault_entries v
        JOIN users u ON u.id = v.user_id)
       ORDER BY happened_at DESC
       LIMIT 15`
    );
    res.json({ activity: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;