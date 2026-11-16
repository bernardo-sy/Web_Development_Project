import { Router } from "express";
import pool from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { requirePin } from "../middleware/pin.js";

const router = Router();
router.use(requireAuth);

function validEntry(body) {
  const { siteName, accountUsername, passwordEncrypted, iv } = body;
  return (
    siteName?.trim() &&
    accountUsername?.trim() &&
    passwordEncrypted &&
    iv &&
    siteName.length <= 255 &&
    accountUsername.length <= 255
  );
}

// GET /api/vault: dashboard list (no passwords, no PIN needed)
router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, site_name, account_username, created_at, updated_at
       FROM vault_entries WHERE user_id = ? ORDER BY site_name`,
      [req.user.id]
    );
    res.json({ total: rows.length, entries: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// GET /api/vault/:id: read one entry including the encrypted password (PIN needed)
router.get("/:id", requirePin, async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT * FROM vault_entries WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ message: "Entry not found" });
    res.json({ entry: rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// POST /api/vault: create (PIN needed)
router.post("/", requirePin, async (req, res) => {
  if (!validEntry(req.body)) {
    return res.status(400).json({ message: "Missing or invalid fields" });
  }
  const { siteName, accountUsername, passwordEncrypted, iv } = req.body;

  try {
    const [result] = await pool.query(
      `INSERT INTO vault_entries (user_id, site_name, account_username, password_encrypted, iv)
       VALUES (?, ?, ?, ?, ?)`,
      [req.user.id, siteName.trim(), accountUsername.trim(), passwordEncrypted, iv]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// PUT /api/vault/:id: update (PIN needed)
router.put("/:id", requirePin, async (req, res) => {
  if (!validEntry(req.body)) {
    return res.status(400).json({ message: "Missing or invalid fields" });
  }
  const { siteName, accountUsername, passwordEncrypted, iv } = req.body;

  try {
    const [result] = await pool.query(
      `UPDATE vault_entries
       SET site_name = ?, account_username = ?, password_encrypted = ?, iv = ?
       WHERE id = ? AND user_id = ?`,
      [siteName.trim(), accountUsername.trim(), passwordEncrypted, iv, req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Entry not found" });
    }
    res.json({ message: "Entry updated" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// DELETE /api/vault/:id: delete (PIN needed)
router.delete("/:id", requirePin, async (req, res) => {
  try {
    const [result] = await pool.query(
      "DELETE FROM vault_entries WHERE id = ? AND user_id = ?",
      [req.params.id, req.user.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Entry not found" });
    }
    res.json({ message: "Entry deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

export default router;