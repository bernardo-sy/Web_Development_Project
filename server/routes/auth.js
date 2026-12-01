import { Router } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import pool from "../db.js";
import { requirePin } from "../middleware/pin.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

function makeToken(user) {
  return jwt.sign({ id: user.id, type: "user" }, process.env.JWT_SECRET, {
    expiresIn: "2h",
  });
}

// POST /api/auth/signup
router.post("/signup", async (req, res) => {
  const { email, password, pin } = req.body;

  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return res.status(400).json({ message: "Enter a valid email" });
  }
  if (!password || password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters" });
  }
  if (!/^\d{6}$/.test(pin || "")) {
    return res.status(400).json({ message: "PIN must be exactly 6 digits" });
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const pinHash = await bcrypt.hash(pin, 12);
    const encryptionSalt = crypto.randomBytes(16).toString("hex");

    const [result] = await pool.query(
      `INSERT INTO users (email, password_hash, pin_hash, encryption_salt)
       VALUES (?, ?, ?, ?)`,
      [email.toLowerCase(), passwordHash, pinHash, encryptionSalt]
    );

    res.status(201).json({ message: "Account created", id: result.insertId });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Email is already registered" });
    }
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  try {
    const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [
      email.toLowerCase(),
    ]);
    const user = rows[0];

    // Same message for unknown email, deleted account, or wrong password
    const invalid = () =>
      res.status(401).json({ message: "Invalid email or password" });

    if (!user || user.status === "deleted") return invalid();

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return invalid();

    // Status is only revealed after the password is correct
    if (user.status === "locked") {
      return res.status(403).json({ message: "Your account is locked. Contact an administrator." });
    }
    if (user.status === "suspended") {
      return res.status(403).json({ message: "Your account is suspended. Contact an administrator." });
    }

    res.json({
      token: makeToken(user),
      user: {
        id: user.id,
        email: user.email,
        encryptionSalt: user.encryption_salt,
        pinTested: Boolean(user.pin_tested),
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/auth/me (needs a valid token)
router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

const MAX_PIN_ATTEMPTS = 5;

// POST /api/auth/verify-pin (needs login token)
router.post("/verify-pin", requireAuth, async (req, res) => {
  const { pin } = req.body;

  if (!/^\d{6}$/.test(pin || "")) {
    return res.status(400).json({ message: "PIN must be exactly 6 digits" });
  }

  try {
    const [rows] = await pool.query(
      `SELECT pin_hash, failed_pin_attempts,
              (pin_locked_until IS NOT NULL AND pin_locked_until > NOW()) AS is_locked
       FROM users WHERE id = ?`,
      [req.user.id]
    );
    const u = rows[0];

    if (u.is_locked) {
      return res.status(429).json({
        message: "Too many wrong attempts. Try again in a few minutes.",
      });
    }

    const match = await bcrypt.compare(pin, u.pin_hash);

    if (!match) {
      const attempts = u.failed_pin_attempts + 1;

      if (attempts >= MAX_PIN_ATTEMPTS) {
        await pool.query(
          `UPDATE users SET failed_pin_attempts = 0,
           pin_locked_until = DATE_ADD(NOW(), INTERVAL 15 MINUTE) WHERE id = ?`,
          [req.user.id]
        );
        return res.status(429).json({
          message: "PIN locked for 15 minutes after too many wrong attempts.",
        });
      }

      await pool.query("UPDATE users SET failed_pin_attempts = ? WHERE id = ?", [
        attempts,
        req.user.id,
      ]);
      return res.status(401).json({
        message: "Incorrect PIN",
        attemptsLeft: MAX_PIN_ATTEMPTS - attempts,
      });
    }

    await pool.query(
      "UPDATE users SET failed_pin_attempts = 0, pin_locked_until = NULL WHERE id = ?",
      [req.user.id]
    );

    const pinToken = jwt.sign(
        { id: req.user.id, purpose: "pin", scope: "user" },
        process.env.JWT_SECRET,
        { expiresIn: "2m" }
    );
    res.json({ pinToken });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/auth/pin-tested (needs login token AND a valid PIN token)
router.post("/pin-tested", requireAuth, requirePin, async (req, res) => {
  try {
    await pool.query("UPDATE users SET pin_tested = 1 WHERE id = ?", [req.user.id]);
    res.json({ message: "PIN test completed" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;